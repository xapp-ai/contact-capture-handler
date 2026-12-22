/*! Copyright (c) 2022, XAPP AI */
import { isChannelActionRequest, isIntentRequest, isSessionEndedRequest } from "stentor-guards";
import { log } from "stentor-logger";
import { Request, RequestSlotMap, Response } from "stentor-models";
import { concatResponseOutput } from "stentor-response";
import {
    existsAndNotEmpty,
    keyFromRequest,
    toResponseOutput,
    capitalize,
    getResponseByTag,
    getSlotValue,
    requestSlotValueToString,
    slotExists,
} from "stentor-utils";

import {
    CaptureRuntimeData,
    ChoicesDisplay,
    ContactCaptureData,
    ContactDataType,
    DataDescriptorBase,
} from "./data";
import { PseudoSlots } from "./model";
import { DEFAULT_RESPONSES } from "./constants";

/**
 * Default capture data fields used when capture.data is not configured or empty.
 * Mirrors the default contact fields used by the form widget (DEFAULT_CONTACT_FIELDS).
 *
 * Note: The chat/programmatic strategy asks for every field sequentially regardless
 * of `required`, so the required values here only affect form widget behavior.
 * Phone and email are both not individually required to match the form widget's
 * mandatoryGroup pattern (at least one of the two is needed).
 *
 * MESSAGE (the job description) is required, matching agent-server's default required
 * fields, and accepts any input since there is no slot to fill it from.
 *
 * Frozen to prevent accidental mutation since this is a shared constant.
 */
export const DEFAULT_CAPTURE_DATA: readonly DataDescriptorBase[] = Object.freeze([
    Object.freeze({
        type: "FULL_NAME" as const,
        questionContentKey: "FullNameQuestionContent",
        slotName: "full_name",
        active: true,
        required: true,
    }),
    Object.freeze({
        type: "PHONE" as const,
        questionContentKey: "PhoneQuestionContent",
        slotName: "phone",
        active: true,
        required: false,
    }),
    Object.freeze({
        type: "EMAIL" as const,
        questionContentKey: "EmailQuestionContent",
        slotName: "email",
        active: true,
        required: false,
    }),
    Object.freeze({
        type: "ZIP" as const,
        questionContentKey: "ZipQuestionContent",
        slotName: "zip",
        active: true,
        required: true,
    }),
    Object.freeze({
        type: "MESSAGE" as const,
        questionContentKey: "MessageQuestionContent",
        slotName: "message",
        active: true,
        required: true,
        acceptAnyInput: true,
    }),
]);

/**
 * Returns a fresh data fields to capture
 *
 * If a channel is passed in, it will filter
 */
export function newLeadGenerationData(data: ContactCaptureData, channel?: "CHAT" | "FORM"): CaptureRuntimeData {
    // Fall back to default capture data when capture.data is not configured or empty.
    // An empty array is treated the same as missing — some information must always be collected.
    const captureData = existsAndNotEmpty(data?.capture?.data) ? data.capture.data : DEFAULT_CAPTURE_DATA;

    // Reference equality — true only when the fallback was used
    if (captureData === DEFAULT_CAPTURE_DATA) {
        log().warn("ContactCaptureData is missing capture.data, using default capture fields.");
    }

    const runtimeData: CaptureRuntimeData = {
        data: captureData
            .filter((value) => {
                return value.active;
            })
            .filter((value) => {
                if (channel && value.channel) {
                    return value.channel === channel || value.channel === "ALL";
                }
                return true;
            })
            .map((value) => ({
                type: value.type,
                enums: value.enums,
                questionContentKey: value.questionContentKey,
                slotName: value.slotName,
                acceptAnyInput: value.acceptAnyInput,
            })),
    };

    runtimeData.lastModifiedMs = new Date().getTime();

    return runtimeData;
}

/**
 * Combines the slot values into one string with one space in between and trimmed.
 *
 * The order of slotNames matters when it assembles the new slot value.
 *
 * @param slots
 * @param slotNames
 * @returns
 */
export function combineSlotValues(slots: RequestSlotMap, slotNames: (number | string)[]): string {
    let value = "";

    slotNames.forEach((name) => {
        if (slots[name] && slots[name].value) {
            value += `${requestSlotValueToString(slots[name].value)} `;
        }
    });

    return value.replace(/\s+/g, " ").trim();
}

// We combine a bunch of slots and put them in the notes section!
export const NOTE_COMPONENTS: string[] = [
    "building_type", // commercial or residential
    "hvac_brand", // brands of HVAC
    "hvac_component", // furnace, thermostat, air handler, etc.
    "hvac_issue", // leaking, broken, frozen
    "exterior_product", // roof, soffit, siding, etc
    "exterior_component", // dupe of exterior_product
    "interior_room", // bathroom, kitchen, etc
    "interior_component", // appliances, etc
    "work_product", // repair,  installation, tune up, etc.
    "consultation", // quote, consultation, estimate, etc.
    "practice_area", // for legal template
];

/**
 * Generates pseudo slots, which are derived from others.
 *
 * Derived slots:
 *   * full_name: Derived from first_name & last_name
 *   * address: Derived from number, street, city, state, zip
 *   * note: Derived from building_type, exterior_product, work_product
 *   * dateTime:  Derived from day, time
 *
 * @param slots
 * @returns
 */
export function generatePseudoSlots(slots: RequestSlotMap, request: Request): PseudoSlots {
    const pseudoSlots: RequestSlotMap = {};

    const nameComponents = ["title", "first_initial", "first_name", "middle_initial", "last_initial", "last_name"];

    if (slots["first_name"] || slots["last_name"]) {
        // Another option here is just check to see if it is NameOnly intent
        // and use the raw query
        const value = combineSlotValues(slots, nameComponents);
        pseudoSlots["full_name"] = {
            name: "full_name",
            value,
        };
    }

    const addressComponents = ["street_number", "street_name"];

    // Make sure the number isn't already in there
    if (slots["street_name"]) {
        // Get their values and combine them into one address
        const value = combineSlotValues(slots, addressComponents);
        pseudoSlots["address"] = {
            name: "address",
            value,
        };
    }

    // Ok.  if we still don't have an address, use the request raw query if it is for an address intent
    if (!pseudoSlots["address"] && isIntentRequest(request) && request.intentId === "Address") {
        pseudoSlots["address"] = {
            name: "address",
            value: request.rawQuery,
        };
    }

    const dateTimeComponents = ["day", "time"];

    // Make sure the number isn't already in there
    if (slots["day"] || slots["time"]) {
        // Get their values and combine them into one address
        const value = combineSlotValues(slots, dateTimeComponents);
        pseudoSlots["dateTime"] = {
            name: "dateTime",
            value,
        };
    }

    if (slotExists(slots, NOTE_COMPONENTS)) {
        // Get their values and combine them into one address
        const value = combineSlotValues(slots, NOTE_COMPONENTS);
        pseudoSlots["note"] = {
            name: "note",
            value,
        };
    }

    return pseudoSlots;
}

/**
 * Opportunity for us to modify the slots based on the incoming requests
 *
 * @param slots - The slots coming in
 * @param request - The full request
 * @param dataType - The data type that was asked for
 * @returns
 */
export function generateAlternativeSlots(
    slots: RequestSlotMap,
    request: Request,
    dataType: ContactDataType,
): RequestSlotMap {
    const alternativeSlots: RequestSlotMap = {};

    const requestSlots = isIntentRequest(request) ? request.slots : undefined;

    const number = getSlotValue(requestSlots, "number");

    const existingFirstName: string = getSlotValue(slots, "first_name") as string;
    const existingLastName: string = getSlotValue(slots, "last_name") as string;

    //const request_title: string = getSlotValue(requestSlots, "title") as string;
    const requestFirstName: string = getSlotValue(requestSlots, "first_name") as string;
    const requestLastName: string = getSlotValue(requestSlots, "last_name") as string;

    const key = keyFromRequest(request);

    switch (dataType) {
        case "PHONE":
            if (!getSlotValue(slots, "phone") && !!number) {
                alternativeSlots.phone = {
                    name: "phone",
                    value: number,
                };
            }
            break;
        case "ADDRESS":
        case "ZIP":
            if (!getSlotValue(slots, "zip") && !!number) {
                alternativeSlots.zip = {
                    name: "zip",
                    value: number,
                };
            }
            break;
        case "LAST_NAME":
            // Case 1: Last name is coming in on the first name slot
            if (!requestLastName && requestFirstName && !existingLastName) {
                // clear out last
                alternativeSlots.last_name = {
                    name: "last_name",
                    value: capitalize(requestFirstName),
                };

                alternativeSlots.first_name = {
                    name: "first_name",
                    value: capitalize(existingFirstName),
                };
            }
            // Case 2: No last name slot or first name slot but we got the fallback
            //         We check the type of intent
            if (!existingLastName && !requestLastName && !requestFirstName) {
                if (isIntentRequest(request) && key === "KnowledgeAnswer") {
                    // Split the query up
                    const query = request.rawQuery;
                    const splitQuery = query.split(" ");
                    if (splitQuery.length === 1) {
                        alternativeSlots.last_name = {
                            name: "last_name",
                            value: capitalize(query),
                        };
                    }
                }
            }
            break;
        case "FIRST_NAME":
        case "FULL_NAME":
            const title: string = getSlotValue(slots, "title") as string;
            const last_initial: string = getSlotValue(slots, "last_initial") as string;

            // Case 1: Sometimes the first name comes in as the last
            if (!title && !existingFirstName && existingLastName) {
                // clear out last
                alternativeSlots.last_name = {
                    name: "last_name",
                    value: "",
                };
                alternativeSlots.first_name = {
                    name: "first_name",
                    value: capitalize(existingLastName),
                };
            }

            // Case 2: Just last initial and no existing last
            if (!existingLastName && last_initial) {
                alternativeSlots.last_name = {
                    name: "last_name",
                    value: capitalize(last_initial),
                };
            }

            // Case 3:
            if (!existingFirstName && !requestFirstName && !requestLastName) {
                if (isIntentRequest(request) && key === "KnowledgeAnswer") {
                    // Split the query up
                    const query = request.rawQuery;
                    const splitQuery = query.split(" ");
                    if (splitQuery.length === 1) {
                        alternativeSlots.first_name = {
                            name: "first_name",
                            value: capitalize(query),
                        };
                    }
                }
            }

            break;
        default:
    }

    return alternativeSlots;
}

/**
 * Determine if the use is just looking for help versus actually requesting
 * a free quote.
 *
 * If the user is redirected from another intent like "i need help with my roof"
 * then
 *
 * @returns
 */
export function lookingForHelp(request: Request): boolean {
    const intentId = isIntentRequest(request) ? request.intentId : undefined;

    const possibleIntents: string[] = ["OCAgent", "HelpIntent", "HelpWith"];
    const isHelpIntentRequest = possibleIntents.includes(intentId);

    if (isHelpIntentRequest) {
        return true;
    }

    const isFromHelpIntentRequest = possibleIntents.includes(request.overrideKey);

    if (isFromHelpIntentRequest) {
        return true;
    }

    // another try, look in the attributes

    const attributes = request.attributes;
    interface ChatResult {
        needsAssistance?: "YES" | "NO" | "MAYBE";
    }
    const chatResult = attributes?.["CHAT_COMPLETION_RESULT"] as ChatResult;

    if (chatResult) {
        const needsAssistance = chatResult.needsAssistance === "YES";
        return !!needsAssistance;
    }

    return false;
}

/**
 * The API code can be imperfect, can incorrectly contain spaces and quotes.
 *
 * @param code
 * @returns
 */
export function cleanCode(code: string): string {
    if (!code) {
        return code;
    }

    return code.replace(/[ "'`]/g, "");
}

function hasReprompt(response: Response): boolean {
    if (response.reprompt) {
        const reprompt = toResponseOutput(response.reprompt);

        return !!reprompt.displayText;
    }

    return false;
}

export function isSessionClosed(request: Request): boolean {
    return isSessionEndedRequest(request) || (isChannelActionRequest(request) && request.action === "FORM_CLOSE");
}
/**
 * Takes your current response and combines it with your aside response
 */
export function concatenateAside(currentResponse: Response, aside: Response | undefined): Response {
    if (!aside) {
        return currentResponse;
    }

    // make a copy
    const response = { ...currentResponse };

    // we may not have a reprompt so we use the output
    const question = hasReprompt(response) ? response.reprompt : response.outputSpeech;
    // this is our question
    const reprompt = concatResponseOutput({ displayText: "\n \n \n", ssml: "" }, toResponseOutput(question));
    response.outputSpeech = concatResponseOutput(toResponseOutput(aside.outputSpeech), toResponseOutput(reprompt), {
        delimiter: "\n\n",
    });
    response.reprompt = response.reprompt;
    response.displays = aside.displays;

    return response;
}

/**
 * Get a default response by tag.
 */
export function getDefaultResponseByTag(contentId: string): Response {
    const disableDefaultResponses = globalThis.process?.env?.DISABLE_DEFAULT_RESPONSES?.toLowerCase() === "true";

    if (disableDefaultResponses) {
        return undefined;
    }

    // now look them up!
    return DEFAULT_RESPONSES.find((response) => response.tag === contentId);
}

/**
 * The response that asks for a field in chat. The first of these that is set:
 *
 * 1. the field's own `question`,
 * 2. the handler's response tagged `questionContentKey`,
 * 3. a selection's `title`, because the standard question only suits a list of services,
 * 4. the standard question for the tag.
 *
 * @param field The field to ask for
 * @param responses The handler's own responses
 * @returns A copy, or undefined when nothing says what to ask
 */
export function getQuestionResponse(field: DataDescriptorBase, responses?: Response[]): Response | undefined {
    const configured = existsAndNotEmpty(responses)
        ? getResponseByTag(responses, field.questionContentKey)
        : undefined;
    const response = configured || getDefaultResponseByTag(field.questionContentKey);

    const question = field.question?.trim() || (!configured && field.type === "SELECTION" && field.title?.trim());
    if (!question) {
        return response ? { ...response } : undefined;
    }

    // toResponseOutput makes it safe to speak; what is shown stays as it was written
    const asked = { ...toResponseOutput(question), displayText: question };
    return {
        tag: field.questionContentKey,
        ...response,
        outputSpeech: { ...toResponseOutput(response?.outputSpeech), ...asked },
        reprompt: { ...toResponseOutput(response?.reprompt), ...asked },
    };
}

/**
 * A choice's words on their own, so "Gutters" is not found in "Guttersnipe".
 */
function choicePattern(choice: string): RegExp {
    const escaped = choice.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
    return new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "iu");
}

/**
 * The choices of a selection that an answer names, in the order the business lists them.
 *
 * @param field The selection
 * @param answer What the visitor picked or typed
 * @returns undefined when it names none, or several where only one can be picked
 */
export function matchChoices(field: DataDescriptorBase, answer: string): string[] | undefined {
    const choices = (field.enums || []).filter((choice) => choice?.trim());
    const said = (answer || "").trim();

    const exact = choices.find((choice) => choice.trim().toLowerCase() === said.toLowerCase());
    if (exact) {
        return [exact];
    }

    // Longest first, and each match is taken out, so "Roof repair" is not also "Roof"
    let rest = said;
    const found = new Set<string>();
    [...choices]
        .sort((a, b) => b.length - a.length)
        .forEach((choice) => {
            const pattern = choicePattern(choice);
            if (pattern.test(rest)) {
                found.add(choice);
                rest = rest.replace(pattern, "\n");
            }
        });

    if (found.size === 0 || (field.radio && found.size > 1)) {
        return undefined;
    }
    return choices.filter((choice) => found.has(choice));
}

/**
 * Several picked choices as one value, worded as the form widget words them, so a lead reads the
 * same whichever it came from: "A", "A and B", "A, B, and C".
 */
export function joinChoices(choices: string[]): string {
    if (choices.length < 3) {
        return choices.join(" and ");
    }
    return `${choices.slice(0, -1).join(", ")}, and ${choices[choices.length - 1]}`;
}

/**
 * What the business wrote to say about the picked choices, or undefined when it wrote nothing.
 */
export function getChoiceReply(field: DataDescriptorBase, picked: string[]): string | undefined {
    const replies = picked
        .map((choice) => field.enumReplies?.find((entry) => entry.value === choice)?.reply?.trim())
        .filter((reply) => !!reply);
    return replies.length > 0 ? replies.join("\n\n") : undefined;
}

/**
 * The choices for the chat widget to draw, or undefined when the field has none.
 */
export function getChoicesDisplay(field: DataDescriptorBase): ChoicesDisplay | undefined {
    const items = (field.enums || []).filter((choice) => choice?.trim()).map((title) => ({ title }));
    if (field.type !== "SELECTION" || items.length === 0) {
        return undefined;
    }
    return { type: "CHOICES", name: "selection", multiple: !field.radio, items };
}
