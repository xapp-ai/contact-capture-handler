/*! Copyright (c) 2026, XAPP AI */
import * as chai from "chai";
import * as sinon from "sinon";
import * as sinonChai from "sinon-chai";

import { Content, Context, CrmService, Handler, IntentRequest, Response } from "stentor-models";
import { ContextBuilder } from "stentor-context";
import { IntentRequestBuilder } from "stentor-request";

import * as Constants from "../../constants";
import type { ContactCaptureData } from "../../data";
import { ContactCaptureHandler } from "../../handler";
import { FormResponseStrategy } from "../FormResponseStrategy";
import { isMultistepForm } from "../../guards";

chai.use(sinonChai);
const expect = chai.expect;

// Reproduces the production maga-plumbing handler payload: a ContactCapture
// handler where data has none of the form/capture fields the form-widget
// strategy expects (no capture, no captureLead, no forms, no CAPTURE_MAIN_FORM,
// no enableFormScheduling). The form-widget channel must still respond with a
// fallback form instead of throwing.
const PROPS_WITHOUT_CAPTURE: Handler<Content, ContactCaptureData> = {
    intentId: "LeadGeneration",
    type: "ContactCaptureHandler",
    appId: "maga-plumbing",
    organizationId: "surefire-local",
    content: {},
    data: {
        inputUnknownStrategy: "REPROMPT",
        chat: { followUp: " " },
    } as unknown as ContactCaptureData,
};

describe(`${FormResponseStrategy.name}`, () => {
    let handler: ContactCaptureHandler;
    let request: IntentRequest;
    let context: Context;

    describe("when handler data is missing capture/forms (form-widget first call)", () => {
        beforeEach(() => {
            handler = new ContactCaptureHandler(PROPS_WITHOUT_CAPTURE);
            request = new IntentRequestBuilder()
                .withSlots({})
                .withIntentId(PROPS_WITHOUT_CAPTURE.intentId)
                .build();
            request.isNewSession = true;

            context = new ContextBuilder().withSessionData({ id: "form-session", data: {} }).build();
            // Intentionally no crmService — exercises the no-availability path
        });

        it("does not throw", async () => {
            const strategy = new FormResponseStrategy();
            let threw: Error | undefined;
            try {
                await strategy.getResponse(handler, request, context);
            } catch (e) {
                threw = e as Error;
            }
            expect(threw, threw && threw.stack).to.be.undefined;
        });

        it("returns a multistep form response", async () => {
            const strategy = new FormResponseStrategy();
            const response = await strategy.getResponse(handler, request, context);
            expect(response).to.exist;
            const display = response.displays && response.displays[0];
            expect(display).to.exist;
            expect(isMultistepForm(display)).to.be.true;
        });
    });

    // Regression: on a second request the strategy short-circuits through
    // addAvailability's else branch where it tries to augment with CRM jobType.
    // With no crmService configured, that path used to crash on
    // crmService.getJobType.
    describe("when continuing a session with a message but no CRM service", () => {
        beforeEach(() => {
            handler = new ContactCaptureHandler(PROPS_WITHOUT_CAPTURE);
            request = new IntentRequestBuilder()
                .withSlots({})
                .withIntentId(PROPS_WITHOUT_CAPTURE.intentId)
                .build();
            request.isNewSession = false;
            request.attributes = {
                // Force the preferred-time form variant where contact_info is
                // a non-crmSubmit step, so the strategy short-circuits through
                // addAvailability instead of attempting to send the lead.
                enablePreferredTime: true,
                data: { step: "contact_info", form: "booking_preferred_time" },
            };

            context = new ContextBuilder()
                .withSessionData({
                    id: "form-session",
                    data: {
                        [Constants.CONTACT_CAPTURE_SLOTS]: {},
                        [Constants.CONTACT_CAPTURE_LIST]: {
                            data: [
                                {
                                    slotName: "message",
                                    type: "MESSAGE",
                                    collectedValue: "Need a quote on a water heater",
                                },
                            ],
                        },
                    },
                })
                .build();
            // Still intentionally no crmService
        });

        it("does not throw on the message-augmentation path", async () => {
            const strategy = new FormResponseStrategy();
            let threw: Error | undefined;
            try {
                await strategy.getResponse(handler, request, context);
            } catch (e) {
                threw = e as Error;
            }
            expect(threw, threw && threw.stack).to.be.undefined;
        });
    });

    // #663: the widget's availability settings (forceAvailabilityClass / jobTypeClasses) must reach
    // the CRM's job-type and availability calls, and a CRM rejection must not throw.
    describe("when a CRM service is configured and the handler carries availabilitySettings", () => {
        const settings = {
            forceAvailabilityClass: "drain-emergency",
            defaultAvailabilityClass: "standard",
            jobTypeClasses: [{ jobTypeId: "1043", classId: "drain-emergency" }],
        };

        let crmService: sinon.SinonStubbedInstance<Partial<CrmService>> & {
            getJobType: sinon.SinonStub;
            getAvailability: sinon.SinonStub;
        };

        // seedBusyDays: when set, the first-time branch of addAvailability is skipped and the
        // getJobType augmentation branch runs instead (that is where the settings/jobType plumbing
        // lives). Left unset, addAvailability takes the first-time getAvailability branch.
        const buildContext = (seedBusyDays: boolean): Context => {
            const data: Record<string, unknown> = {
                [Constants.CONTACT_CAPTURE_SLOTS]: {},
                [Constants.CONTACT_CAPTURE_LIST]: {
                    data: [
                        {
                            slotName: "message",
                            type: "MESSAGE",
                            collectedValue: "My drain is backed up",
                        },
                    ],
                },
            };
            if (seedBusyDays) {
                data[Constants.CONTACT_CAPTURE_BUSY_DAYS] = {
                    range: { start: null, end: null },
                    unavailabilities: [],
                };
            }
            const c = new ContextBuilder().withSessionData({ id: "form-session", data }).build();
            // No withServices() on ContextBuilder — inject the stub directly.
            (c.services as { crmService?: Partial<CrmService> }).crmService = crmService;
            return c;
        };

        beforeEach(() => {
            const props: Handler<Content, ContactCaptureData> = {
                ...PROPS_WITHOUT_CAPTURE,
                data: {
                    ...PROPS_WITHOUT_CAPTURE.data,
                    availabilitySettings: settings,
                } as unknown as ContactCaptureData,
            };
            handler = new ContactCaptureHandler(props);
            request = new IntentRequestBuilder()
                .withSlots({})
                .withIntentId(props.intentId)
                .build();
            request.isNewSession = false;
            request.attributes = {
                enablePreferredTime: true,
                data: { step: "contact_info", form: "booking_preferred_time" },
            };

            crmService = {
                getJobType: sinon.stub().resolves({ id: "1043", class: "drain-emergency" }),
                getAvailability: sinon.stub().resolves({ range: { start: null, end: null }, unavailabilities: [] }),
            } as never;
        });

        it("passes the handler's availabilitySettings into getJobType as the 3rd arg", async () => {
            context = buildContext(true);
            const strategy = new FormResponseStrategy();
            await strategy.getResponse(handler, request, context);

            expect(crmService.getJobType).to.have.been.calledOnce;
            const thirdArg = crmService.getJobType.firstCall.args[2];
            expect(thirdArg).to.deep.include({
                forceAvailabilityClass: "drain-emergency",
                jobTypeClasses: settings.jobTypeClasses,
            });
        });

        it("passes availabilitySettings through to getAvailability alongside the jobType", async () => {
            context = buildContext(true);
            const strategy = new FormResponseStrategy();
            await strategy.getResponse(handler, request, context);

            expect(crmService.getAvailability).to.have.been.called;
            const options = crmService.getAvailability.lastCall.args[1];
            expect(options).to.include({ forceAvailabilityClass: "drain-emergency" });
            expect(options.jobType).to.deep.equal({ id: "1043", class: "drain-emergency" });
        });

        it("does not throw when the first-time getAvailability rejects, and stores no busy days", async () => {
            crmService.getAvailability.rejects(new Error("CRM down"));
            context = buildContext(false); // first-time branch: getAvailability called directly
            const strategy = new FormResponseStrategy();

            let threw: Error | undefined;
            try {
                await strategy.getResponse(handler, request, context);
            } catch (e) {
                threw = e as Error;
            }
            expect(threw, threw && threw.stack).to.be.undefined;
            expect(context.session.get(Constants.CONTACT_CAPTURE_BUSY_DAYS)).to.not.exist;
        });

        it("does not throw when getJobType rejects, and skips the availability augmentation", async () => {
            crmService.getJobType.rejects(new Error("classifier down"));
            context = buildContext(true); // augmentation branch: getJobType is called
            const strategy = new FormResponseStrategy();

            let threw: Error | undefined;
            try {
                await strategy.getResponse(handler, request, context);
            } catch (e) {
                threw = e as Error;
            }
            expect(threw, threw && threw.stack).to.be.undefined;
            // getJobType failed, so no jobType-based availability refetch happened.
            expect(crmService.getAvailability).to.not.have.been.called;
        });
    });

    // #727: the visitor's contact travels to getAvailability, and a new or changed location
    // (ADDRESS / ZIP) refetches availability once -- for CRMs that rank slots by where the visitor is.
    describe("visitor contact on getAvailability", () => {
        const seededBusyDays = {
            range: { start: null as string, end: null as string },
            unavailabilities: [{ date: { date: "2026-10-01" }, available: false }],
        };
        const freshBusyDays = {
            range: { start: null as string, end: null as string },
            unavailabilities: [{ date: { date: "2026-10-02" }, available: false }],
        };

        let crmService: {
            getJobType: sinon.SinonStub;
            getAvailability: sinon.SinonStub;
        };

        const buildContext = (list: Record<string, unknown>[], extra: Record<string, unknown> = {}): Context => {
            const c = new ContextBuilder()
                .withSessionData({
                    id: "form-session",
                    data: {
                        [Constants.CONTACT_CAPTURE_SLOTS]: {},
                        [Constants.CONTACT_CAPTURE_LIST]: { data: list },
                        ...extra,
                    },
                })
                .build();
            (c.services as { crmService?: Partial<CrmService> }).crmService = crmService as never;
            return c;
        };

        const zipList = (zip: string): Record<string, unknown>[] => [
            { slotName: "full_name", type: "FULL_NAME", collectedValue: "Jane Doe" },
            { slotName: "zip", type: "ZIP", collectedValue: zip },
        ];

        beforeEach(() => {
            handler = new ContactCaptureHandler(PROPS_WITHOUT_CAPTURE);
            request = new IntentRequestBuilder().withSlots({}).withIntentId(PROPS_WITHOUT_CAPTURE.intentId).build();
            request.isNewSession = false;
            request.attributes = {
                enablePreferredTime: true,
                data: { step: "contact_info", form: "booking_preferred_time" },
            };
            crmService = {
                getJobType: sinon.stub().resolves({ id: "1043" }),
                getAvailability: sinon.stub().resolves(freshBusyDays),
            };
        });

        it("passes no contact on the first call when nothing is collected", async () => {
            request.isNewSession = true;
            context = new ContextBuilder().withSessionData({ id: "form-session", data: {} }).build();
            (context.services as { crmService?: Partial<CrmService> }).crmService = crmService as never;

            await new FormResponseStrategy().getResponse(handler, request, context);

            expect(crmService.getAvailability).to.have.been.calledOnce;
            expect(crmService.getAvailability.firstCall.args[1]).to.not.have.property("contact");
        });

        it("passes the contact on the first call when something is already collected", async () => {
            context = buildContext(zipList("33602"));

            await new FormResponseStrategy().getResponse(handler, request, context);

            expect(crmService.getAvailability).to.have.been.calledOnce;
            expect(crmService.getAvailability.firstCall.args[1].contact).to.deep.equal({
                name: "Jane Doe",
                zip: "33602",
            });
        });

        it("fetches exactly once more when the zip is first collected, carrying the contact", async () => {
            context = buildContext(zipList("33602"), { [Constants.CONTACT_CAPTURE_BUSY_DAYS]: seededBusyDays });
            const strategy = new FormResponseStrategy();

            const response = await strategy.getResponse(handler, request, context);

            expect(crmService.getAvailability).to.have.been.calledOnce;
            expect(crmService.getAvailability.firstCall.args[1].contact).to.deep.equal({
                name: "Jane Doe",
                zip: "33602",
            });
            expect(response.context.active[0].parameters.busyDays).to.equal("2026-10-02");

            // A later step with the same location does not fetch again
            await strategy.getResponse(handler, request, context);
            expect(crmService.getAvailability).to.have.been.calledOnce;
        });

        it("fetches once when the address is first collected", async () => {
            context = buildContext(
                [{ slotName: "address", type: "ADDRESS", collectedValue: "1 Main St, Tampa, FL" }],
                { [Constants.CONTACT_CAPTURE_BUSY_DAYS]: seededBusyDays },
            );
            const strategy = new FormResponseStrategy();

            await strategy.getResponse(handler, request, context);
            await strategy.getResponse(handler, request, context);

            expect(crmService.getAvailability).to.have.been.calledOnce;
            expect(crmService.getAvailability.firstCall.args[1].contact).to.deep.equal({
                address: "1 Main St, Tampa, FL",
            });
        });

        it("does not refetch when no location has been collected", async () => {
            context = buildContext([{ slotName: "full_name", type: "FULL_NAME", collectedValue: "Jane Doe" }], {
                [Constants.CONTACT_CAPTURE_BUSY_DAYS]: seededBusyDays,
            });

            await new FormResponseStrategy().getResponse(handler, request, context);

            expect(crmService.getAvailability).to.not.have.been.called;
        });

        it("fetches again when the location changes", async () => {
            context = buildContext(zipList("33602"), { [Constants.CONTACT_CAPTURE_BUSY_DAYS]: seededBusyDays });
            const strategy = new FormResponseStrategy();

            await strategy.getResponse(handler, request, context);

            const list = context.session.get(Constants.CONTACT_CAPTURE_LIST);
            list.data[1].collectedValue = "33603";
            context.session.set(Constants.CONTACT_CAPTURE_LIST, list);

            await strategy.getResponse(handler, request, context);

            expect(crmService.getAvailability).to.have.been.calledTwice;
            expect(crmService.getAvailability.secondCall.args[1].contact).to.deep.include({ zip: "33603" });
        });

        it("keeps the known job type and settings on a location refetch", async () => {
            const settings = { forceAvailabilityClass: "drain-emergency" };
            handler = new ContactCaptureHandler({
                ...PROPS_WITHOUT_CAPTURE,
                data: { ...PROPS_WITHOUT_CAPTURE.data, availabilitySettings: settings } as unknown as ContactCaptureData,
            });
            context = buildContext(zipList("33602"), {
                [Constants.CONTACT_CAPTURE_BUSY_DAYS]: seededBusyDays,
                [Constants.CONTACT_CAPTURE_JOB_TYPE]: { id: "1043" },
            });

            await new FormResponseStrategy().getResponse(handler, request, context);

            const options = crmService.getAvailability.firstCall.args[1];
            expect(options).to.include({ forceAvailabilityClass: "drain-emergency" });
            expect(options.jobType).to.deep.equal({ id: "1043" });
        });

        it("carries the contact on a job-type refetch, in a single call", async () => {
            context = buildContext(
                [...zipList("33602"), { slotName: "message", type: "MESSAGE", collectedValue: "My drain is backed up" }],
                { [Constants.CONTACT_CAPTURE_BUSY_DAYS]: seededBusyDays },
            );
            const strategy = new FormResponseStrategy();

            await strategy.getResponse(handler, request, context);

            expect(crmService.getAvailability).to.have.been.calledOnce;
            const options = crmService.getAvailability.firstCall.args[1];
            expect(options.jobType).to.deep.equal({ id: "1043" });
            expect(options.contact).to.deep.equal({ name: "Jane Doe", zip: "33602" });

            // The location was sent with the job-type refetch, so the next step does not refetch
            await strategy.getResponse(handler, request, context);
            expect(crmService.getAvailability).to.have.been.calledOnce;
        });

        it("keeps the previous busy days when the location refetch fails", async () => {
            crmService.getAvailability.rejects(new Error("CRM down"));
            context = buildContext(zipList("33602"), { [Constants.CONTACT_CAPTURE_BUSY_DAYS]: seededBusyDays });

            let threw: Error | undefined;
            let response: Response | undefined;
            try {
                response = await new FormResponseStrategy().getResponse(handler, request, context);
            } catch (e) {
                threw = e as Error;
            }

            expect(threw, threw && threw.stack).to.be.undefined;
            expect(crmService.getAvailability).to.have.been.calledOnce;
            expect(context.session.get(Constants.CONTACT_CAPTURE_BUSY_DAYS)).to.deep.equal(seededBusyDays);
            expect(response.context.active[0].parameters.busyDays).to.equal("2026-10-01");
        });
    });

    // #671: on the crmSubmit step of an externalBooking-enabled form, the strategy returns a
    // FORM_STEP_UPDATE carrying the partner config built from the SESSION-ACCUMULATED slots
    // (not the display-only submit-step payload), and still sends the lead exactly once.
    describe("external booking handoff on submit", () => {
        const EXTERNAL_BOOKING = {
            enabled: true,
            provider: "costguide" as const,
            advertiserId: 4944,
            campaignId: "6a283d45eddcf",
            campaignKey: "6YGTmNKxtjMDVkWPLwgC",
            // Single-trade contractor: resolves without a model call, so this stays a test of the
            // strategy's wiring rather than of the classifier (which has its own suite).
            allowedTrades: ["Roofing - Asphalt Install or Replace"],
        };

        let sendLead: sinon.SinonStub;

        const buildHandler = (externalBooking: unknown): ContactCaptureHandler =>
            new ContactCaptureHandler({
                ...PROPS_WITHOUT_CAPTURE,
                data: {
                    enableFormScheduling: true,
                    CAPTURE_MAIN_FORM: "main",
                    capture: { data: [] },
                    forms: [
                        {
                            type: "FORM",
                            name: "main",
                            steps: [
                                { name: "confirmation", crmSubmit: true, final: true, nextAction: "submit", fields: [] },
                            ],
                        },
                    ],
                    externalBooking,
                } as unknown as ContactCaptureData,
            });

        // Visitor data accumulated across earlier steps and persisted to the session, exactly as
        // handler.ts assembles it. The confirmation (crmSubmit) step itself is display-only.
        const buildContext = (): Context =>
            new ContextBuilder()
                .withSessionData({
                    id: "form-session",
                    data: {
                        [Constants.CONTACT_CAPTURE_SLOTS]: {
                            full_name: { name: "full_name", value: "Jane Doe" },
                            email: { name: "email", value: "jane@example.com" },
                            phone: { name: "phone", value: "5550000000" },
                            zip: { name: "zip", value: "17002" },
                            help_type: { name: "help_type", value: "roofing" },
                        },
                        [Constants.CONTACT_CAPTURE_LIST]: { data: [] },
                    },
                })
                .build();

        const buildRequest = (): IntentRequest => {
            const r = new IntentRequestBuilder().withSlots({}).withIntentId(PROPS_WITHOUT_CAPTURE.intentId).build();
            r.isNewSession = false;
            // Display-only submit-step payload: no contact fields here.
            r.attributes = { data: { step: "confirmation", form: "main", result: {} } };
            return r;
        };

        /**
         * Gives the enquiry classifier a message to read and an answer to give. Without both it
         * fails open to "booking", which is the behaviour every other test here relies on.
         */
        const stubEnquiry = (type: string): void => {
            const slots = context.session.get(Constants.CONTACT_CAPTURE_SLOTS) as Record<string, unknown>;
            slots.message = { name: "message", value: "Cancel appointment" };
            context.session.set(Constants.CONTACT_CAPTURE_SLOTS, slots);
            (context.services as { llmService?: unknown }).llmService = {
                generate: () => Promise.resolve({ text: JSON.stringify({ type, reasoning: "test" }) }),
            };
        };

        beforeEach(() => {
            sendLead = sinon.stub(ContactCaptureHandler, "sendLead").resolves({ success: true, id: "lead-123" } as never);
        });

        afterEach(() => {
            sendLead.restore();
        });

        it("returns a FORM_STEP_UPDATE built from accumulated slots, and sends the lead once", async () => {
            handler = buildHandler(EXTERNAL_BOOKING);
            context = buildContext();
            const response = await new FormResponseStrategy().getResponse(handler, buildRequest(), context);

            expect(sendLead).to.have.been.calledOnce;
            expect(context.session.get(Constants.CONTACT_CAPTURE_EXISTING_REF_ID)).to.equal("lead-123");

            const display = response.displays && (response.displays[0] as Record<string, unknown>);
            expect(display).to.exist;
            expect(display?.type).to.equal("FORM_STEP_UPDATE");
            expect(display?.step).to.equal("book_appointment");
            const config = (display?.externalWidget as { config: Record<string, unknown> }).config;
            // Built from accumulated slots, NOT the empty submit-step payload.
            expect(config).to.deep.include({
                firstName: "Jane",
                lastName: "Doe",
                email: "jane@example.com",
                phone: "555-000-0000",
                zipCode: "17002",
                trade: "Roofing - Asphalt Install or Replace",
            });
        });

        it("still sends the handoff when the trade cannot be resolved, carrying the visitor but no trade", async () => {
            // It used to omit the FORM_STEP_UPDATE entirely, which left the partner widget with
            // only the static advertiser config -- so it restarted its own flow and asked the
            // homeowner for the zip, name, address, email and phone they had just given us.
            handler = buildHandler({ ...EXTERNAL_BOOKING, allowedTrades: [], defaultTrade: undefined });
            context = buildContext();
            const response = await new FormResponseStrategy().getResponse(handler, buildRequest(), context);

            expect(sendLead).to.have.been.calledOnce;
            const stepUpdate = (response.displays || []).find(
                (d) => (d as Record<string, unknown>).type === "FORM_STEP_UPDATE",
            ) as { externalWidget?: { config?: Record<string, unknown> } } | undefined;

            expect(stepUpdate, "the handoff should still be offered").to.not.equal(undefined);
            const config = stepUpdate?.externalWidget?.config ?? {};
            expect(config).to.not.have.property("trade");
            expect(config.advertiserId).to.equal(EXTERNAL_BOOKING.advertiserId);
            // The point of the change: the visitor's own details still travel.
            expect(config).to.have.property("firstName");
        });

        it("points the step update at the same step the form actually carries", async () => {
            // stepName is free-form and a reserved name is refused when the form is built, so
            // the submit response has to refuse it the same way or it aims the widget at a step
            // that is not there.
            handler = buildHandler({ ...EXTERNAL_BOOKING, stepName: "booking_request_received" });
            context = buildContext();

            const response = await new FormResponseStrategy().getResponse(handler, buildRequest(), context);

            const display = response.displays && (response.displays[0] as Record<string, unknown>);
            expect(display?.step).to.equal("book_appointment");
        });

        describe("enquiries the partner cannot handle", () => {
            const stepUpdateFrom = (response: { displays?: unknown[] }): Record<string, unknown> =>
                (response.displays || [])[0] as Record<string, unknown>;

            it("sends a cancellation to the message step and never loads the partner script", async () => {
                handler = buildHandler(EXTERNAL_BOOKING);
                context = buildContext();
                stubEnquiry("cancellation");

                const response = await new FormResponseStrategy().getResponse(handler, buildRequest(), context);

                const update = stepUpdateFrom(response as { displays?: unknown[] });
                expect(update.step).to.equal("booking_not_supported");
                expect(update).to.not.have.property("externalWidget");
            });

            it("records on the lead why the handoff was skipped", async () => {
                handler = buildHandler(EXTERNAL_BOOKING);
                context = buildContext();
                stubEnquiry("spam");

                await new FormResponseStrategy().getResponse(handler, buildRequest(), context);

                expect(sendLead.getCall(0).args[1]).to.deep.include({
                    externalBookingDivertedAs: "spam",
                });
            });

            it("leaves a real booking alone", async () => {
                handler = buildHandler(EXTERNAL_BOOKING);
                context = buildContext();
                stubEnquiry("booking");

                const response = await new FormResponseStrategy().getResponse(handler, buildRequest(), context);

                const update = stepUpdateFrom(response as { displays?: unknown[] });
                expect(update.step).to.equal("book_appointment");
                expect(update).to.have.property("externalWidget");
            });

            it("honours an app that opts out of diverting", async () => {
                handler = buildHandler({ ...EXTERNAL_BOOKING, unsupportedEnquiry: { types: [] } });
                context = buildContext();
                stubEnquiry("spam");

                const response = await new FormResponseStrategy().getResponse(handler, buildRequest(), context);

                expect(stepUpdateFrom(response as { displays?: unknown[] }).step).to.equal("book_appointment");
            });
        });

        // Mis-classification is a when, not an if. Without provenance on the lead the only
        // signal is a customer complaint; with it we can count how often and see why.
        describe("trade provenance on the lead", () => {
            const extrasFromSendLead = (): Record<string, unknown> =>
                sendLead.getCall(0).args[1] as Record<string, unknown>;

            it("records the resolved trade and how it resolved", async () => {
                handler = buildHandler(EXTERNAL_BOOKING);
                context = buildContext();
                await new FormResponseStrategy().getResponse(handler, buildRequest(), context);

                expect(extrasFromSendLead()).to.deep.include({
                    externalBookingTrade: "Roofing - Asphalt Install or Replace",
                    externalBookingTradeResolution: "single-trade",
                });
            });

            // The lead keeps the trade we resolved; the partner is handed the category's
            // canonical trade. Without recording the second one there is no way to answer
            // "what did we actually send for this lead?" except by asking CostGuide.
            it("records what was posted to the partner, not just what was resolved", async () => {
                handler = buildHandler({
                    ...EXTERNAL_BOOKING,
                    allowedTrades: ["Roofing - Repair"],
                    defaultTrade: "Roofing - Repair",
                });
                context = buildContext();
                await new FormResponseStrategy().getResponse(handler, buildRequest(), context);

                expect(extrasFromSendLead()).to.deep.include({
                    externalBookingTrade: "Roofing - Repair",
                    externalBookingTradePosted: "Roofing - Asphalt Install or Replace",
                });
            });

            it("records the omitted case too, rather than leaving it invisible", async () => {
                handler = buildHandler({ ...EXTERNAL_BOOKING, allowedTrades: [], defaultTrade: undefined });
                context = buildContext();
                await new FormResponseStrategy().getResponse(handler, buildRequest(), context);

                const extras = extrasFromSendLead();
                expect(extras.externalBookingTradeResolution).to.equal("omitted");
                expect(extras.externalBookingTrade).to.equal(undefined);
                expect(extras.externalBookingTradePosted).to.equal(undefined);
            });

            it("leaves an app with no externalBooking entirely untouched", async () => {
                handler = buildHandler(undefined);
                context = buildContext();
                await new FormResponseStrategy().getResponse(handler, buildRequest(), context);

                expect(extrasFromSendLead()).to.not.have.property("externalBookingTradeResolution");
            });
        });
    });

    // #687: the form widget sends a per-submission `eventId` in the FORM_SUBMIT payload's
    // `extras`, stable across a retry of that submission. It is the only field on this path
    // that can identify a duplicate lead, and it was being dropped: FormActionResponseData
    // did not declare `extras`, and the extras bag is otherwise built only from top-level
    // request.attributes.
    describe("extras from the FORM_SUBMIT payload", () => {
        let sendLead: sinon.SinonStub;

        const buildHandler = (): ContactCaptureHandler =>
            new ContactCaptureHandler({
                ...PROPS_WITHOUT_CAPTURE,
                data: {
                    enableFormScheduling: true,
                    CAPTURE_MAIN_FORM: "main",
                    capture: { data: [] },
                    forms: [
                        {
                            type: "FORM",
                            name: "main",
                            steps: [
                                { name: "confirmation", crmSubmit: true, final: true, nextAction: "submit", fields: [] },
                            ],
                        },
                    ],
                } as unknown as ContactCaptureData,
            });

        const buildContext = (): Context =>
            new ContextBuilder()
                .withSessionData({
                    id: "form-session",
                    data: {
                        [Constants.CONTACT_CAPTURE_SLOTS]: {
                            full_name: { name: "full_name", value: "Jane Doe" },
                            email: { name: "email", value: "jane@example.com" },
                        },
                        [Constants.CONTACT_CAPTURE_LIST]: { data: [] },
                    },
                })
                .build();

        const buildRequest = (data: Record<string, unknown>): IntentRequest => {
            const r = new IntentRequestBuilder().withSlots({}).withIntentId(PROPS_WITHOUT_CAPTURE.intentId).build();
            r.isNewSession = false;
            r.attributes = { data: { step: "confirmation", form: "main", result: {}, ...data } };
            return r;
        };

        const sentExtras = (): Record<string, unknown> => sendLead.firstCall.args[1] as Record<string, unknown>;

        beforeEach(() => {
            sendLead = sinon
                .stub(ContactCaptureHandler, "sendLead")
                .resolves({ success: true, id: "lead-123" } as never);
        });

        afterEach(() => {
            sendLead.restore();
        });

        it("passes the submission eventId through to the lead extras", async () => {
            const request = buildRequest({ extras: { eventId: "evt-abc-123" } });

            await new FormResponseStrategy().getResponse(buildHandler(), request, buildContext());

            expect(sendLead).to.have.been.calledOnce;
            expect(sentExtras().eventId).to.equal("evt-abc-123");
        });

        it("passes through other client-supplied extras alongside it", async () => {
            const request = buildRequest({
                extras: { eventId: "evt-abc-123", fbp: "fb.1.123.456", fbc: "fb.1.123.789" },
            });

            await new FormResponseStrategy().getResponse(buildHandler(), request, buildContext());

            expect(sentExtras()).to.deep.include({
                eventId: "evt-abc-123",
                fbp: "fb.1.123.456",
                fbc: "fb.1.123.789",
            });
        });

        // The bag carries values we derive server-side. A client must not be able to
        // overwrite them by naming its own key the same thing.
        it("keeps locally-derived values when the client sends a colliding key", async () => {
            const request = buildRequest({
                extras: {
                    eventId: "evt-abc-123",
                    source: "spoofed-source",
                    externalId: "spoofed-session",
                    crmFlags: { spoofed: true },
                    isAbandoned: true,
                },
            });

            await new FormResponseStrategy().getResponse(buildHandler(), request, buildContext());

            const extras = sentExtras();
            expect(extras.eventId).to.equal("evt-abc-123");
            expect(extras.source).to.not.equal("spoofed-source");
            expect(extras.externalId).to.not.equal("spoofed-session");
            expect(extras.crmFlags).to.not.deep.equal({ spoofed: true });
            expect(extras.isAbandoned).to.equal(false);
        });

        // These values are persisted on the lead and forwarded to CRMs, and they come
        // straight from a browser. Only bounded scalars are worth carrying -- the widget
        // never sends anything else.
        it("drops non-scalar values rather than forwarding them to the CRM", async () => {
            const request = buildRequest({
                extras: {
                    eventId: "evt-abc-123",
                    nested: { deeply: { nope: true } },
                    list: [1, 2, 3],
                    fn: "ok-string",
                    count: 42,
                    flag: false,
                },
            });

            await new FormResponseStrategy().getResponse(buildHandler(), request, buildContext());

            const extras = sentExtras();
            expect(extras.eventId).to.equal("evt-abc-123");
            expect(extras.fn).to.equal("ok-string");
            expect(extras.count).to.equal(42);
            expect(extras.flag).to.equal(false);
            expect(extras).to.not.have.property("nested");
            expect(extras).to.not.have.property("list");
        });

        it("truncates an over-long value", async () => {
            const request = buildRequest({ extras: { eventId: "x".repeat(5000) } });

            await new FormResponseStrategy().getResponse(buildHandler(), request, buildContext());

            const eventId = sentExtras().eventId as string;
            expect(eventId.length).to.be.lessThan(5000);
        });

        it("caps how many client-supplied keys are carried", async () => {
            const many: Record<string, unknown> = {};
            for (let i = 0; i < 200; i++) {
                many[`key_${i}`] = `value_${i}`;
            }

            const request = buildRequest({ extras: many });

            await new FormResponseStrategy().getResponse(buildHandler(), request, buildContext());

            const extras = sentExtras();
            const carried = Object.keys(extras).filter((k) => k.startsWith("key_"));
            expect(carried.length).to.be.lessThan(200);
            // The server-derived keys are untouched by the cap.
            expect(extras).to.have.property("externalId", request.sessionId);
        });

        it("still sends the lead when the payload has no extras at all", async () => {
            const request = buildRequest({});

            await new FormResponseStrategy().getResponse(buildHandler(), request, buildContext());

            expect(sendLead).to.have.been.calledOnce;
            const extras = sentExtras();
            expect(extras).to.exist;
            expect(extras.eventId).to.be.undefined;
            // The locally-derived keys are still there. externalId is the *request's*
            // session id, which is what identifies the visitor's conversation.
            expect(extras).to.have.property("externalId", request.sessionId);
        });
    });

    // #741: live CRM booking windows and request-only scheduling travel to the widget on the
    // BusyDays context, next to busyDays.
    describe("live slots and schedulingDisabled on the BusyDays context", () => {
        const SCHEDULE = { timezone: "America/Los_Angeles", days: {} };

        // 15:00Z-19:00Z on Oct 22 is 08:00-12:00 in Los Angeles
        const liveAvailability = {
            range: { start: null as string, end: null as string },
            unavailabilities: [
                {
                    date: { date: "2026-10-22" },
                    available: true,
                    timeSlots: [
                        {
                            range: {
                                start: { date: "2026-10-22", time: "15:00:00", tz: "Z" },
                                end: { date: "2026-10-22", time: "19:00:00", tz: "Z" },
                            },
                            available: true,
                        },
                        {
                            range: {
                                start: { date: "2026-10-22", time: "19:00:00", tz: "Z" },
                                end: { date: "2026-10-22", time: "23:00:00", tz: "Z" },
                            },
                            available: false,
                        },
                    ],
                },
                {
                    date: { date: "2026-10-23" },
                    available: false,
                    timeSlots: [
                        {
                            range: {
                                start: { date: "2026-10-23", time: "15:00:00", tz: "Z" },
                                end: { date: "2026-10-23", time: "19:00:00", tz: "Z" },
                            },
                            available: false,
                        },
                    ],
                },
            ],
        };

        let crmService: { getAvailability: sinon.SinonStub };

        const buildHandler = (extra: Record<string, unknown> = {}): ContactCaptureHandler =>
            new ContactCaptureHandler({
                ...PROPS_WITHOUT_CAPTURE,
                data: { ...PROPS_WITHOUT_CAPTURE.data, ...extra } as unknown as ContactCaptureData,
            });

        const buildContext = (data: Record<string, unknown> = {}): Context => {
            const c = new ContextBuilder().withSessionData({ id: "form-session", data }).build();
            (c.services as { crmService?: Partial<CrmService> }).crmService = crmService as never;
            return c;
        };

        const busyDaysParameters = (response: Response): Record<string, unknown> => {
            const active = response.context?.active?.find((a) => a.name === "BusyDays");
            return active?.parameters as Record<string, unknown>;
        };

        beforeEach(() => {
            request = new IntentRequestBuilder().withSlots({}).withIntentId(PROPS_WITHOUT_CAPTURE.intentId).build();
            request.isNewSession = true;
            crmService = { getAvailability: sinon.stub().resolves(liveAvailability) };
        });

        it("adds offeringsByDate for a DATETIME form, open windows only, in the schedule timezone", async () => {
            handler = buildHandler({ preferredTimeSchedule: SCHEDULE });
            context = buildContext();

            const response = await new FormResponseStrategy().getResponse(handler, request, context);

            expect(busyDaysParameters(response)).to.deep.equal({
                busyDays: "2026-10-23",
                offeringsByDate: {
                    "2026-10-22": [{ start: "08:00", end: "12:00" }],
                    "2026-10-23": [],
                },
            });
        });

        it("ignores timeSlots for a chips form", async () => {
            handler = buildHandler();
            context = buildContext();

            const response = await new FormResponseStrategy().getResponse(handler, request, context);

            expect(busyDaysParameters(response)).to.deep.equal({ busyDays: "2026-10-23" });
        });

        it("sends exactly today's context when the CRM sets neither field", async () => {
            crmService.getAvailability.resolves({
                range: { start: null, end: null },
                unavailabilities: [{ date: { date: "2026-10-01" }, available: false }],
            });
            handler = buildHandler({ preferredTimeSchedule: SCHEDULE });
            context = buildContext();

            const response = await new FormResponseStrategy().getResponse(handler, request, context);

            expect(response.context.active).to.deep.equal([
                { name: "BusyDays", timeToLive: {}, parameters: { busyDays: "2026-10-01" } },
            ]);
        });

        it("passes schedulingDisabled through", async () => {
            crmService.getAvailability.resolves({
                range: { start: null, end: null },
                unavailabilities: [],
                schedulingDisabled: true,
            });
            handler = buildHandler({ preferredTimeSchedule: SCHEDULE });
            context = buildContext();

            const response = await new FormResponseStrategy().getResponse(handler, request, context);

            expect(busyDaysParameters(response)).to.deep.equal({ busyDays: "", schedulingDisabled: true });
        });

        it("does not send schedulingDisabled when the CRM sets it false", async () => {
            crmService.getAvailability.resolves({
                range: { start: null, end: null },
                unavailabilities: [],
                schedulingDisabled: false,
            });
            handler = buildHandler();
            context = buildContext();

            const response = await new FormResponseStrategy().getResponse(handler, request, context);

            expect(busyDaysParameters(response)).to.deep.equal({ busyDays: "" });
        });

        it("serves both fields from the session-cached availability without refetching", async () => {
            const cached = { ...liveAvailability, schedulingDisabled: true };
            handler = buildHandler({ preferredTimeSchedule: SCHEDULE });
            context = buildContext({
                [Constants.CONTACT_CAPTURE_SLOTS]: {},
                [Constants.CONTACT_CAPTURE_LIST]: { data: [] },
                [Constants.CONTACT_CAPTURE_BUSY_DAYS]: cached,
            });
            request.isNewSession = false;
            request.attributes = {
                enablePreferredTime: true,
                data: { step: "contact_info", form: "booking_preferred_time" },
            };

            const response = await new FormResponseStrategy().getResponse(handler, request, context);

            expect(crmService.getAvailability).to.not.have.been.called;
            expect(busyDaysParameters(response)).to.deep.equal({
                busyDays: "2026-10-23",
                offeringsByDate: {
                    "2026-10-22": [{ start: "08:00", end: "12:00" }],
                    "2026-10-23": [],
                },
                schedulingDisabled: true,
            });
        });

        it("caches the new fields on the session", async () => {
            const withDisabled = { ...liveAvailability, schedulingDisabled: true };
            crmService.getAvailability.resolves(withDisabled);
            handler = buildHandler({ preferredTimeSchedule: SCHEDULE });
            context = buildContext();

            await new FormResponseStrategy().getResponse(handler, request, context);

            expect(context.session.get(Constants.CONTACT_CAPTURE_BUSY_DAYS)).to.deep.equal(withDisabled);
        });

        describe("on submit with scheduling disabled", () => {
            let sendLead: sinon.SinonStub;

            beforeEach(() => {
                sendLead = sinon.stub(ContactCaptureHandler, "sendLead").resolves({ success: true, id: "lead-1" } as never);
            });

            afterEach(() => {
                sendLead.restore();
            });

            it("still sends the lead with no date or time collected", async () => {
                handler = buildHandler({
                    enableFormScheduling: true,
                    CAPTURE_MAIN_FORM: "main",
                    capture: { data: [] },
                    preferredTimeSchedule: SCHEDULE,
                    forms: [
                        {
                            type: "FORM",
                            name: "main",
                            steps: [
                                { name: "confirmation", crmSubmit: true, final: true, nextAction: "submit", fields: [] },
                            ],
                        },
                    ],
                });
                context = buildContext({
                    [Constants.CONTACT_CAPTURE_SLOTS]: {
                        full_name: { name: "full_name", value: "Jane Doe" },
                        phone: { name: "phone", value: "5550000000" },
                    },
                    [Constants.CONTACT_CAPTURE_LIST]: { data: [] },
                    [Constants.CONTACT_CAPTURE_BUSY_DAYS]: {
                        range: { start: null, end: null },
                        unavailabilities: [],
                        schedulingDisabled: true,
                    },
                });
                request.isNewSession = false;
                request.attributes = { data: { step: "confirmation", form: "main", result: {} } };

                await new FormResponseStrategy().getResponse(handler, request, context);

                expect(sendLead).to.have.been.calledOnce;
                const sentSlots = sendLead.firstCall.args[0];
                expect(sentSlots).to.not.have.property("preferred_time");
                expect(sentSlots).to.not.have.property("preferred_date");
            });
        });
    });

    // #749: a lead taken after hours gets the next business day's morning held back.
    // stentor-api#6961: for an app on the Availability API engine, the CRM service's answer covers
    // every date from today to the horizon, and the widget takes days, windows and the horizon
    // from it instead of applying its own busy-day defaults.
    describe("Availability API engine on the BusyDays context", () => {
        // 13:00Z-17:00Z on Dec 3 is 08:00-12:00 in New York; Dec 4 is closed.
        const engineAvailability = {
            range: {
                start: { date: "2026-12-03", tz: "America/New_York" },
                end: { date: "2026-12-04", tz: "America/New_York" },
            },
            unavailabilities: [
                {
                    date: { date: "2026-12-03" },
                    available: true,
                    timeSlots: [
                        {
                            range: {
                                start: { date: "2026-12-03", time: "08:00:00", tz: "-05:00" },
                                end: { date: "2026-12-03", time: "12:00:00", tz: "-05:00" },
                            },
                            available: true,
                        },
                    ],
                },
                { date: { date: "2026-12-04" }, available: false, timeSlots: [] as unknown[] },
            ],
        };
        const SETTINGS = { timezone: "America/New_York" };

        let crmService: { getAvailability: sinon.SinonStub };

        const buildHandler = (extra: Record<string, unknown> = {}): ContactCaptureHandler =>
            new ContactCaptureHandler({
                ...PROPS_WITHOUT_CAPTURE,
                data: { ...PROPS_WITHOUT_CAPTURE.data, ...extra } as unknown as ContactCaptureData,
            });

        const buildContext = (): Context => {
            const c = new ContextBuilder().withSessionData({ id: "engine-session", data: {} }).build();
            (c.services as { crmService?: Partial<CrmService> }).crmService = crmService as never;
            return c;
        };

        const busyDaysParameters = (response: Response): Record<string, unknown> => {
            const active = response.context?.active?.find((a) => a.name === "BusyDays");
            return active?.parameters as Record<string, unknown>;
        };

        beforeEach(() => {
            request = new IntentRequestBuilder().withSlots({}).withIntentId(PROPS_WITHOUT_CAPTURE.intentId).build();
            request.isNewSession = true;
            crmService = { getAvailability: sinon.stub().resolves(engineAvailability) };
        });

        it("marks the source, the horizon and every date's windows for a chips form", async () => {
            handler = buildHandler({ availabilityFromEngine: true, availabilitySettings: SETTINGS });
            context = buildContext();

            const response = await new FormResponseStrategy().getResponse(handler, request, context);

            expect(busyDaysParameters(response)).to.deep.equal({
                busyDays: "2026-12-04",
                offeringsByDate: {
                    "2026-12-03": [{ start: "08:00", end: "12:00" }],
                    "2026-12-04": [],
                },
                availabilitySource: "engine",
                availableUntil: "2026-12-04",
            });
        });

        it("uses the schedule's timezone for a DATETIME form", async () => {
            handler = buildHandler({
                availabilityFromEngine: true,
                availabilitySettings: SETTINGS,
                preferredTimeSchedule: { timezone: "America/Chicago", days: {} },
            });
            context = buildContext();

            const response = await new FormResponseStrategy().getResponse(handler, request, context);

            expect(busyDaysParameters(response).offeringsByDate).to.deep.equal({
                "2026-12-03": [{ start: "07:00", end: "11:00" }],
                "2026-12-04": [],
            });
            expect(busyDaysParameters(response).availabilitySource).to.equal("engine");
        });

        it("sends no offerings without a timezone, but still the source and horizon", async () => {
            handler = buildHandler({ availabilityFromEngine: true });
            context = buildContext();

            const response = await new FormResponseStrategy().getResponse(handler, request, context);

            expect(busyDaysParameters(response)).to.deep.equal({
                busyDays: "2026-12-04",
                availabilitySource: "engine",
                availableUntil: "2026-12-04",
            });
        });

        it("leaves the context as it was when the switch is off", async () => {
            handler = buildHandler({ availabilitySettings: SETTINGS });
            context = buildContext();

            const response = await new FormResponseStrategy().getResponse(handler, request, context);

            expect(busyDaysParameters(response)).to.deep.equal({ busyDays: "2026-12-04" });
        });

        it("does not claim the engine when the answer has no horizon (the engine did not answer)", async () => {
            crmService.getAvailability.resolves({
                range: { start: null, end: null },
                unavailabilities: [{ date: { date: "2026-12-04" }, available: false }],
            });
            handler = buildHandler({ availabilityFromEngine: true, availabilitySettings: SETTINGS });
            context = buildContext();

            const response = await new FormResponseStrategy().getResponse(handler, request, context);

            expect(busyDaysParameters(response)).to.deep.equal({ busyDays: "2026-12-04" });
        });

        it("does not claim the engine when the horizon is not a date", async () => {
            crmService.getAvailability.resolves({
                ...engineAvailability,
                range: { start: { date: "2026-12-03" }, end: { date: "next week" } },
            });
            handler = buildHandler({ availabilityFromEngine: true, availabilitySettings: SETTINGS });
            context = buildContext();

            const response = await new FormResponseStrategy().getResponse(handler, request, context);

            expect(busyDaysParameters(response)).to.not.have.property("availabilitySource");
            expect(busyDaysParameters(response)).to.not.have.property("availableUntil");
        });

        it("sends no BusyDays context when getAvailability fails", async () => {
            crmService.getAvailability.rejects(new Error("boom"));
            handler = buildHandler({ availabilityFromEngine: true, availabilitySettings: SETTINGS });
            context = buildContext();

            const response = await new FormResponseStrategy().getResponse(handler, request, context);

            expect(busyDaysParameters(response)).to.equal(undefined);
        });
    });

    describe("nextBusinessDayBlock on the BusyDays context", () => {
        const AFTER_HOURS_SETTINGS = {
            timezone: "America/Chicago",
            defaultBusyDays: { afterHoursNextDayBlockedUntil: "12:00" },
        };
        // Saturday 2026-11-14 10:00 in Chicago (UTC-6)
        const SATURDAY_MORNING = new Date("2026-11-14T16:00:00Z");
        // Tuesday 2026-11-10 15:00 in Chicago
        const TUESDAY_AFTERNOON = new Date("2026-11-10T21:00:00Z");

        let clock: sinon.SinonFakeTimers;

        const buildHandler = (availabilitySettings: Record<string, unknown>): ContactCaptureHandler =>
            new ContactCaptureHandler({
                ...PROPS_WITHOUT_CAPTURE,
                data: { ...PROPS_WITHOUT_CAPTURE.data, availabilitySettings } as unknown as ContactCaptureData,
            });

        const buildContext = (crmService?: Partial<CrmService>): Context => {
            const c = new ContextBuilder().withSessionData({ id: "form-session", data: {} }).build();
            if (crmService) {
                (c.services as { crmService?: Partial<CrmService> }).crmService = crmService as never;
            }
            return c;
        };

        const busyDaysContext = (response: Response) => response.context?.active?.find((a) => a.name === "BusyDays");

        beforeEach(() => {
            request = new IntentRequestBuilder().withSlots({}).withIntentId(PROPS_WITHOUT_CAPTURE.intentId).build();
            request.isNewSession = true;
        });

        afterEach(() => {
            clock?.restore();
        });

        it("adds the block next to busyDays when the lead arrives after hours", async () => {
            clock = sinon.useFakeTimers({ now: SATURDAY_MORNING, toFake: ["Date"] });
            const crmService = {
                getAvailability: sinon.stub().resolves({
                    range: { start: null, end: null },
                    unavailabilities: [{ date: { date: "2026-11-20" }, available: false }],
                }),
            };
            handler = buildHandler(AFTER_HOURS_SETTINGS);
            context = buildContext(crmService);

            const response = await new FormResponseStrategy().getResponse(handler, request, context);

            expect(busyDaysContext(response)?.parameters).to.deep.equal({
                busyDays: "2026-11-20",
                nextBusinessDayBlock: { date: "2026-11-16", blockedUntil: "12:00" },
            });
        });

        it("sends the block on its own when there is no CRM availability", async () => {
            clock = sinon.useFakeTimers({ now: SATURDAY_MORNING, toFake: ["Date"] });
            handler = buildHandler(AFTER_HOURS_SETTINGS);
            context = buildContext();

            const response = await new FormResponseStrategy().getResponse(handler, request, context);

            expect(busyDaysContext(response)).to.deep.equal({
                name: "BusyDays",
                timeToLive: {},
                parameters: { nextBusinessDayBlock: { date: "2026-11-16", blockedUntil: "12:00" } },
            });
        });

        it("adds nothing during business hours", async () => {
            clock = sinon.useFakeTimers({ now: TUESDAY_AFTERNOON, toFake: ["Date"] });
            handler = buildHandler(AFTER_HOURS_SETTINGS);
            context = buildContext();

            const response = await new FormResponseStrategy().getResponse(handler, request, context);

            expect(busyDaysContext(response)).to.be.undefined;
        });

        it("adds nothing when the timezone was not stamped", async () => {
            clock = sinon.useFakeTimers({ now: SATURDAY_MORNING, toFake: ["Date"] });
            handler = buildHandler({ defaultBusyDays: AFTER_HOURS_SETTINGS.defaultBusyDays });
            context = buildContext();

            const response = await new FormResponseStrategy().getResponse(handler, request, context);

            expect(busyDaysContext(response)).to.be.undefined;
        });
    });
});
