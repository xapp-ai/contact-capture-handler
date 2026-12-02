/*! Copyright (c) 2023, XAPP AI */

import { hasSessionId } from "stentor-guards";
import { log } from "stentor-logger";
import {
    Context,
    CrmService,
    CrmServiceAvailability,
    CrmServiceAvailabilityOptions,
    CrmServiceAvailabilitySettings,
    CrmServiceJobType,
    Display,
    Response,
    Request,
    RequestSlotMap,
    SessionStore,
    TimeSlotSchedule,
} from "stentor-models";
import { requestSlotValueToString } from "stentor-utils";
import { compileResponse } from "stentor-response";

import * as Constants from "../constants";
import { CaptureRuntimeData } from "../data";
import { isSessionClosed, newLeadGenerationData } from "../utils";
import { ContactCaptureHandler } from "../handler";

import { ResponseStrategy } from "./ResponseStrategy";
import { getFormResponse, getStepFromData } from "./utils/forms";
import {
    buildExternalBookingConfig,
    EXTERNAL_BOOKING_UNSUPPORTED_STEP_NAME,
    handoffStepName,
    toCategoryTrade,
} from "./utils/externalBooking";
import { canDivertEnquiry, classifyEnquiry, EnquiryResolution, isUnsupportedEnquiry } from "./utils/enquiryClassifier";
import { resolveBookingTrade, TradeResolution } from "./utils/tradeClassifier";
import { availabilityLocationKey, buildAvailabilityContact } from "./utils/availabilityContact";
import { buildOfferingsByDate, hasTimeSlots, OfferingsByDate } from "./utils/liveSlots";
import { nextBusinessDayBlock } from "./utils/nextBusinessDayBlock";

/**
 * Action response data object
 */
export interface FormActionResponseData {
    // The form attributes (name/value pairs)
    result: object;

    // The form name and the form stage (step) where the data was submitted from
    form: string;
    step: string;

    // Was this the last step?
    last: boolean;

    // When we need to respond with another (usually dynamic) form to continue
    followupForm?: string;

    /**
     * Client-supplied values carried alongside the submission, merged into the lead's
     * extras bag. Notably `eventId`: a per-submission id the form widget mints once and
     * resends unchanged on every retry of that submission, which makes it the only field
     * on this path able to identify a duplicate lead (#687).
     *
     * Untrusted. Merged *under* the values derived server-side, so a client cannot
     * overwrite `source`, `externalId`, `crmFlags` and friends by naming a key the same.
     */
    extras?: Record<string, unknown>;
}

/**
 * Caps on what a browser can push into the lead's extras. Generous next to what the
 * widget actually sends (a handful of short strings: eventId, fbp, fbc).
 */
const MAX_SUBMITTED_EXTRAS_KEYS = 25;
const MAX_SUBMITTED_EXTRAS_VALUE_LENGTH = 1024;

/**
 * Narrows the client-supplied `extras` of a FORM_SUBMIT down to bounded scalars.
 *
 * These values are persisted on the lead and forwarded to CRM integrations, and they
 * arrive from a browser -- so nested objects, arrays and unbounded strings have no
 * business travelling any further. Everything the widget legitimately sends is a short
 * string, so anything else is either a mistake or an attack.
 */
function sanitizeSubmittedExtras(submitted: unknown): Record<string, unknown> {
    if (!submitted || typeof submitted !== "object" || Array.isArray(submitted)) {
        return {};
    }

    const sanitized: Record<string, unknown> = {};
    let dropped = 0;

    for (const [key, value] of Object.entries(submitted as Record<string, unknown>)) {
        if (Object.keys(sanitized).length >= MAX_SUBMITTED_EXTRAS_KEYS) {
            dropped++;
            continue;
        }

        if (typeof value === "string") {
            sanitized[key] = value.slice(0, MAX_SUBMITTED_EXTRAS_VALUE_LENGTH);
        } else if (typeof value === "number" || typeof value === "boolean") {
            sanitized[key] = value;
        } else {
            dropped++;
        }
    }

    if (dropped > 0) {
        log().warn(`Dropped ${dropped} unsupported value(s) from the submitted form extras`);
    }

    return sanitized;
}

function leadSummary(slots: RequestSlotMap, leadDataList: CaptureRuntimeData): string {
    if (!leadDataList?.data) {
        return "";
    }

    let summary = "=== Collected Attributes ===";

    for (const name in slots) {
        if (slots.hasOwnProperty(name)) {
            const slot = slots[name];
            const value = JSON.stringify(slot.value || slot.rawValue);
            summary += `\n    ● ${name}: ${value}`;
        }
    }

    // for (const d of leadDataList.data) {
    //     const name = d.slotName || d.type;
    //     const value = JSON.stringify(d.collectedValue || "");
    //     summary += `\n\t${name}: ${value}`;
    // }

    return summary;
}

/**
 * Turns the busy days to date strings comma delimited for easier widget consumption.
 *
 * @param busyDays
 */
function formatBusyDays(busyDays: CrmServiceAvailability): string {
    const busyDates: string[] = [];

    busyDays.unavailabilities.forEach((value) => {
        if (!value.available) {
            busyDates.push(value.date.date);
        }
    });

    return busyDates.join(",");
}

/**
 * The live-scheduling parameters that sit next to busyDays on the BusyDays context (#741).
 *
 * Empty when the CRM sets neither timeSlots nor schedulingDisabled, so the context is unchanged.
 *
 * @param availability
 * @param schedule The DATETIME field's schedule; without one the form uses chips and timeSlots are ignored
 */
function liveScheduling(
    availability: CrmServiceAvailability,
    schedule: TimeSlotSchedule | undefined,
    engineTimezone?: string,
): { offeringsByDate?: OfferingsByDate; schedulingDisabled?: boolean } {
    const parameters: { offeringsByDate?: OfferingsByDate; schedulingDisabled?: boolean } = {};

    if (hasTimeSlots(availability)) {
        // The engine's windows also drive a chips form's time choices, in the business's timezone.
        const timezone = schedule?.timezone || engineTimezone;
        if (timezone) {
            parameters.offeringsByDate = buildOfferingsByDate(availability, timezone);
        } else {
            log().debug("CRM returned live time slots but the form uses chips; ignoring them");
        }
    }

    if (availability.schedulingDisabled) {
        parameters.schedulingDisabled = true;
    }

    return parameters;
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * The last date an Availability API engine answer covers, or undefined when the answer is not
 * one: the switch is off, or the CRM service fell back to an answer with no horizon.
 */
function engineHorizon(availability: CrmServiceAvailability | undefined, engine: boolean): string | undefined {
    const end = availability?.range?.end?.date;
    return engine && typeof end === "string" && ISO_DATE.test(end) ? end : undefined;
}

export class FormResponseStrategy implements ResponseStrategy {
    public async getResponse(handler: ContactCaptureHandler, request: Request, context: Context): Promise<Response> {
        const slots: RequestSlotMap = context.session.get(Constants.CONTACT_CAPTURE_SLOTS);

        // Our response that we will end up returning
        let response: Response;

        let leadDataList: CaptureRuntimeData = context.session.get(Constants.CONTACT_CAPTURE_LIST);

        const origin = request.attributes?.origin || "unknown";
        // Always use enablePreferredTime from the request if it's there, otherwise use origin and if it is rwg
        // const enablePreferredTime: boolean = typeof request?.attributes?.enablePreferredTime === "boolean" ? request.attributes.enablePreferredTime : origin === "rwg";
        // A couple ways to determine enablePreferredTime
        let enablePreferredTime = false;
        if (typeof handler.data.enablePreferredTime === "boolean") {
            enablePreferredTime = handler.data.enablePreferredTime;
        } else if (typeof request?.attributes?.enablePreferredTime === "boolean") {
            enablePreferredTime = request.attributes.enablePreferredTime;
        } else if (origin === "rwg") {
            enablePreferredTime = true;
        }

        const service: string | undefined =
            typeof request?.attributes?.service === "string" ? request.attributes.service : undefined;

        // First request through, they don't have the lead data list
        // so we generate one and send it on.  This handles a majority of the form requests
        // Note: We check isIntentRequest because it is possible that we have existing leads data BUT we are in a new session
        // which means we have to just start over.
        if (!leadDataList || request.isNewSession) {
            leadDataList = newLeadGenerationData(handler.data, "FORM");

            // First call - send the main form
            response = getFormResponse(handler.data, {
                formName: handler.data.CAPTURE_MAIN_FORM,
                service,
                enablePreferredTime,
            });

            // Update the list on session
            context.session.set(Constants.CONTACT_CAPTURE_LIST, leadDataList);

            // First availability
            await this.addAvailability(
                response,
                context.services.crmService,
                context.session,
                handler.data?.availabilitySettings,
                handler.data?.preferredTimeSchedule,
                handler.data?.availabilityFromEngine === true,
            );

            return response;
        }

        // Based on slots figure out if anything is missing
        leadDataList.data.forEach((data) => {
            const slot = slots[data.slotName];
            if (slot && slot.value) {
                data.collectedValue = requestSlotValueToString(slot.value);
            } else if (data.acceptAnyInput) {
                data.collectedValue = request.rawQuery;
            }
        });

        // Find the next piece of data that is is missing
        const nextRequiredData = leadDataList.data.find((data) => {
            return !data.collectedValue;
        });

        if (nextRequiredData) {
            // Update the list on session
            context.session.set(Constants.CONTACT_CAPTURE_LIST, leadDataList);

            // This means the form finished but we still are missing data. Check the blueprint.
            // log().warn(`Form widget didn't collect this attribute: "${nextRequiredData.slotName}"`);
        }

        const isAbandoned = isSessionClosed(request);

        // Whether the just-submitted step is the crm-submitting step; the external-booking
        // handoff below only fires on that step. (The visitor's data is read from the
        // session-accumulated `slots`, not this step's payload -- see below.)
        let isCrmSubmitStep = false;

        if (!isAbandoned) {
            // Data will only exist when it is a ChannelActionRequest
            const data: FormActionResponseData = request.attributes?.data as FormActionResponseData;

            // debug here
            if (!data?.step) {
                log().warn("No step in the data");
                // eslint-disable-next-line no-console
                console.log(request);
                // eslint-disable-next-line no-console
                console.log(data);
            }
            const stepFromData = getStepFromData(
                handler.data,
                { formName: data?.form, enablePreferredTime, service },
                data?.step,
            );

            // Carry the crm-submit flag out of this block; the visitor data itself is read from
            // the accumulated slots after the lead is sent (this step's payload is display-only).
            isCrmSubmitStep = !!stepFromData?.crmSubmit;

            // Send the requested form
            if (data.followupForm) {
                response = getFormResponse(handler.data, { formName: data.followupForm, enablePreferredTime, service });
                await this.addAvailability(
                    response,
                    context.services.crmService,
                    context.session,
                    handler.data?.availabilitySettings,
                    handler.data?.preferredTimeSchedule,
                    handler.data?.availabilityFromEngine === true,
                );
                return response;
            }

            // Don't submit until the form says so
            if (!stepFromData.crmSubmit) {
                response = {};
                await this.addAvailability(
                    response,
                    context.services.crmService,
                    context.session,
                    handler.data?.availabilitySettings,
                    handler.data?.preferredTimeSchedule,
                    handler.data?.availabilityFromEngine === true,
                );
                return response;
            }

            // Form widget has to say we are finished (unless session is closed)
            // if (!stepFromData.final) {
            //     return {};
            // }
        }

        const existingRefId = context.session.get(Constants.CONTACT_CAPTURE_EXISTING_REF_ID);
        const jobType = context.session.get(Constants.CONTACT_CAPTURE_JOB_TYPE);

        // if we created a CRM object and then closed, then we are done
        if (isAbandoned && existingRefId) {
            log().info(`Abandoned and has existingRefEd ${existingRefId}, returning`);
            return {};
        }

        // Send the lead if we got here

        const externalBooking = handler.data?.externalBooking;

        // Resolve the partner trade BEFORE the lead is sent, so how it resolved is recorded on the
        // lead itself rather than being invisible. Mis-classification is a when, not an if, and
        // this is the difference between "a customer complained" and "we can see it happened".
        let tradeResolution: TradeResolution | undefined;
        let enquiryResolution: EnquiryResolution | undefined;
        if (externalBooking?.enabled && isCrmSubmitStep) {
            const messageSlot = slots?.message ? requestSlotValueToString(slots.message.value) : undefined;
            const helpType = slots?.help_type ? requestSlotValueToString(slots.help_type.value) : service;

            // Both classifiers read the same message, and the visitor is waiting on this
            // response, so they run together rather than one after the other.
            const [trade, enquiry] = await Promise.all([
                resolveBookingTrade({
                    externalBooking,
                    description: messageSlot,
                    chips: helpType ? [helpType] : [],
                    llmService: context.services.llmService,
                }),
                // Skipped outright where the app has opted out of diverting: the answer could
                // not change anything, and this is a model call the visitor waits for.
                canDivertEnquiry(externalBooking.unsupportedEnquiry)
                    ? classifyEnquiry({
                          description: messageSlot,
                          chips: helpType ? [helpType] : [],
                          llmService: context.services.llmService,
                      })
                    : Promise.resolve({ type: "booking" as const }),
            ]);
            tradeResolution = trade;
            enquiryResolution = enquiry;
            log().info(`CostGuide trade resolved as "${tradeResolution.trade}" (${tradeResolution.method})`);
            if (isUnsupportedEnquiry(enquiry.type, externalBooking.unsupportedEnquiry)) {
                log().info(`Enquiry classified as "${enquiry.type}"; the handoff is skipped.`);
            }
        }

        const url: string = request.attributes?.currentUrl as string;
        // Re-read rather than reusing the `data` const above, which is block-scoped to the
        // !isAbandoned branch. An abandoned session may or may not carry a payload, hence
        // the optional chaining.
        const submitted = request.attributes?.data as FormActionResponseData | undefined;
        const extras = {
            // Client-supplied extras go in FIRST so every server-derived value below wins
            // on a key collision -- these arrive from the browser and are not trusted.
            // This is what carries the widget's per-submission `eventId` through to the
            // lead, the id a duplicate can be recognised by (#687). Nothing consumes it
            // yet; stentor-api does that.
            ...sanitizeSubmittedExtras(submitted?.extras),
            // this is a duplicate of source on ExternalLead
            // leaving as is for now
            source: url || "unknown",
            // adding this to be more descriptive
            currentUrl: url,
            externalId: hasSessionId(request) ? request.sessionId : "unknown",
            existingRefId,
            jobTypeId: jobType?.id,
            // Fall back to the widget's forced/default class when there is no AI-derived job type,
            // so a force-classed campaign widget still tags its leads (#663). Note the existing
            // misspelling of the key — handler.ts reads `extras.avalabilityClassId` verbatim.
            avalabilityClassId:
                jobType?.class ??
                handler.data?.availabilitySettings?.forceAvailabilityClass ??
                handler.data?.availabilitySettings?.defaultAvailabilityClass,
            crmFlags: handler.data?.crmFlags,
            isAbandoned,
            // Flat rather than nested: the leads index is queried on flat keys, and an
            // "omitted" row is exactly the one we will want to count later.
            ...(tradeResolution
                ? {
                      externalBookingTrade: tradeResolution.trade,
                      // What the partner is actually handed, which is the category's canonical
                      // trade rather than the one above. Recorded because the two differ: asked
                      // "what did we send for this lead?", the only other answer is to ask
                      // CostGuide.
                      externalBookingTradePosted: toCategoryTrade(tradeResolution.trade),
                      externalBookingTradeResolution: tradeResolution.method,
                      externalBookingTradeConfidence: tradeResolution.confidence,
                      externalBookingTradeReasoning: tradeResolution.reasoning,
                  }
                : {}),
            // Why a handoff was skipped, where it was. Without it a diverted lead is
            // indistinguishable from one the partner simply had nothing for.
            ...(enquiryResolution && isUnsupportedEnquiry(enquiryResolution.type, externalBooking?.unsupportedEnquiry)
                ? {
                      externalBookingDivertedAs: enquiryResolution.type,
                      externalBookingDivertedReasoning: enquiryResolution.reasoning,
                  }
                : {}),
        };

        // In case of a form, there is no transcript. The data is the "transcript".
        const leadTranscript = context.session.transcript();
        if (leadTranscript && leadTranscript.length > 0) {
            leadTranscript[0].message = `\n${leadSummary(slots, leadDataList)}`;
        }

        // Send the lead time!
        const leadSendResult = await ContactCaptureHandler.sendLead(
            slots,
            extras,
            leadDataList,
            leadTranscript,
            context.services.crmService,
            request,
            context.services.eventService,
            compileResponse(response, request, context),
        );

        log().info(`Lead Sent ? ${leadSendResult.success} (id=${leadSendResult.id})`);

        // Clean lead gathering list. This will restart the interview.
        // Correction. Widget will reset the session. Keep it.
        // context.session.set(Constants.CONTACT_CAPTURE_LIST, undefined);

        // Never ends. We send partials
        // context.session.set(Constants.CONTACT_CAPTURE_SENT, leadSendResult.success);

        context.session.set(Constants.CONTACT_CAPTURE_EXISTING_REF_ID, leadSendResult.id);

        // form widget - no response, unless we're handing off to an external booking widget.
        // The lead is already recorded above; this only returns the partner config the widget
        // mounts its handoff step with. We do NOT deliver the lead to the partner.
        response = {};
        if (externalBooking?.enabled && isCrmSubmitStep) {
            // Build from the SESSION-ACCUMULATED slots -- the same source sendLead() uses above.
            // The crmSubmit step (confirmation) is display-only, so this step's own payload holds
            // no contact fields; reading it here would ship an empty handoff config.
            const accumulated: Record<string, unknown> = {};
            for (const name of Object.keys(slots || {})) {
                accumulated[name] = requestSlotValueToString(slots[name]?.value);
            }

            // A cancellation or a spam submission cannot become an appointment. Send the visitor
            // to the message step and build no config: the widget loads the partner script from
            // the handoff step's externalWidget, so an enquiry that never reaches that step
            // never reaches the partner either.
            const diverted =
                enquiryResolution && isUnsupportedEnquiry(enquiryResolution.type, externalBooking.unsupportedEnquiry);
            if (diverted) {
                response = {
                    displays: [
                        {
                            type: "FORM_STEP_UPDATE",
                            step: EXTERNAL_BOOKING_UNSUPPORTED_STEP_NAME,
                        } as unknown as Display,
                    ],
                };
            } else {
                const config = buildExternalBookingConfig({
                    result: accumulated,
                    trade: tradeResolution?.trade,
                    externalBooking,
                });
                // The config is always built now -- the visitor's details travel whether or not a
                // trade resolved, and only the trade key drops out when it did not.
                const stepUpdate = {
                    type: "FORM_STEP_UPDATE",
                    step: handoffStepName(externalBooking),
                    externalWidget: { config },
                } as unknown as Display;
                response = { displays: [stepUpdate] };
            }
        }
        await this.addAvailability(
            response,
            context.services.crmService,
            context.session,
            handler.data?.availabilitySettings,
            handler.data?.preferredTimeSchedule,
            handler.data?.availabilityFromEngine === true,
        );
        return response;
    }

    private async addAvailability(
        response: Response,
        crmService: CrmService,
        session: SessionStore,
        settings?: CrmServiceAvailabilitySettings,
        schedule?: TimeSlotSchedule,
        engine = false,
    ): Promise<Response> {
        const leadDataList: CaptureRuntimeData = session.get(Constants.CONTACT_CAPTURE_LIST);

        let busyDays: CrmServiceAvailability = session.get(
            Constants.CONTACT_CAPTURE_BUSY_DAYS,
        ) as CrmServiceAvailability;

        // What the visitor has entered so far; CRMs that don't use it ignore it (#727)
        const contact = buildAvailabilityContact(leadDataList);
        const location = availabilityLocationKey(contact);

        const fetchAvailability = async (options: CrmServiceAvailabilityOptions): Promise<void> => {
            if (contact) {
                options.contact = contact;
            }

            // Recorded before the call, like the description: one fetch per location change,
            // even when it fails.
            if (location) {
                session.set(Constants.CONTACT_CAPTURE_AVAILABILITY_LOCATION, location);
            }

            try {
                busyDays = await crmService.getAvailability(
                    {
                        start: null,
                        end: null,
                    },
                    options,
                );

                session.set(Constants.CONTACT_CAPTURE_BUSY_DAYS, busyDays);
            } catch (e) {
                // Keeps the previous busy days
                log().warn(`getAvailability failed, continuing without busy days: ${(e as Error).message}`);
            }
        };

        // First time?
        if (!busyDays && typeof crmService?.getAvailability === "function") {
            await fetchAvailability({ ...settings });
        } else {
            let refetched = false;

            if (leadDataList?.data && typeof crmService?.getJobType === "function") {
                // Try to augment if we have a description
                const messageData = leadDataList.data.find((data) => {
                    return data.slotName?.toLowerCase() === "message";
                });

                if (messageData?.collectedValue) {
                    const description = messageData.collectedValue?.trim();
                    const existingDescription = session.get(Constants.CONTACT_CAPTURE_DESCRIPTION);

                    // Only call if description changed
                    if (description !== existingDescription) {
                        session.set(Constants.CONTACT_CAPTURE_DESCRIPTION, description);

                        // Pass the in-scope availability settings so forceAvailabilityClass /
                        // jobTypeClasses can influence which class the job resolves to (#663).
                        // Guarded like getAvailability below: a classifier failure must not break the
                        // whole request — we just skip the job-type-based availability refetch.
                        let jobType: CrmServiceJobType | undefined;
                        try {
                            jobType = await crmService.getJobType(description, undefined, settings);
                        } catch (e) {
                            log().warn(
                                `getJobType failed, skipping availability augmentation: ${(e as Error).message}`,
                            );
                        }
                        const existingJobType = session.get(Constants.CONTACT_CAPTURE_JOB_TYPE);

                        // Only call if the jobType changed (visitor changed the description)
                        if (jobType?.id !== existingJobType?.id && typeof crmService?.getAvailability === "function") {
                            session.set(Constants.CONTACT_CAPTURE_JOB_TYPE, jobType);

                            let options: CrmServiceAvailabilityOptions = {
                                jobType,
                            };

                            if (settings) {
                                options = {
                                    ...options,
                                    ...settings,
                                };
                            }

                            await fetchAvailability(options);
                            refetched = true;
                        }
                    }
                }
            }

            // The visitor's location arrived or changed since availability was last fetched
            if (
                !refetched &&
                location &&
                location !== session.get(Constants.CONTACT_CAPTURE_AVAILABILITY_LOCATION) &&
                typeof crmService?.getAvailability === "function"
            ) {
                const jobType: CrmServiceJobType | undefined = session.get(Constants.CONTACT_CAPTURE_JOB_TYPE);

                await fetchAvailability({
                    ...(jobType ? { jobType } : {}),
                    ...settings,
                });
            }
        }

        // Held back from a lead taken after hours (#749); the widget reads it even without CRM busy days.
        const block = nextBusinessDayBlock(new Date(), settings?.defaultBusyDays, settings?.timezone);

        // Skip busyDays when undefined — formatBusyDays would dereference it.
        const availableUntil = engineHorizon(busyDays, engine);

        if (busyDays || block) {
            response.context = {
                active: [
                    {
                        name: "BusyDays",
                        timeToLive: {},
                        // Context parameters are typed as strings, but the form widget reads
                        // offeringsByDate, schedulingDisabled and nextBusinessDayBlock as objects and a boolean.
                        parameters: {
                            ...(busyDays && {
                                busyDays: formatBusyDays(busyDays),
                                ...liveScheduling(busyDays, schedule, availableUntil && settings?.timezone),
                            }),
                            // The answer covers every date to the horizon: the widget applies no
                            // busy-day rules of its own (stentor-api#6961).
                            ...(availableUntil && { availabilitySource: "engine", availableUntil }),
                            ...(block && { nextBusinessDayBlock: block }),
                        } as unknown as { [key: string]: string },
                    },
                ],
            };
        }

        return response;
    }
}
