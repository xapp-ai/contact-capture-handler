/*! Copyright (c) 2022, XAPP AI */
import type { AddressAutocompleteParameters, CrmServiceAvailabilitySettings, MultistepForm } from "stentor-models";
import type { QuestionAnsweringData } from "@xapp/question-answering-handler";

import type { PlacesService } from "./services/PlacesService/models";
import type { FormResponseProps } from "./strategies/utils/forms";

export type ContactDataType =
    | "FIRST_NAME"
    | "LAST_NAME"
    | "FULL_NAME"
    | "PHONE"
    | "ZIP"
    | "ADDRESS"
    | "EMAIL"
    | "SELECTION"
    | "COMPANY"
    | "ORGANIZATION"
    | "MESSAGE"
    | "DATE_TIME";

export interface ContactCaptureService {
    /**
     * ID for the service option, typically slugified label
     */
    id: string;
    /**
     * Label displayed to the user
     */
    label: string;
    /**
     * Reserving these for future use, a description of the service
     */
    description?: string;
    /**
     * Optional price for the service
     */
    price?: string;
    /**
     * Does the service require the user to provide a date
     */
    requiresDate?: boolean;
}

export interface ContactCaptureData extends QuestionAnsweringData, Pick<FormResponseProps, "enablePreferredTime" | "turnOffFirstAvailableDay" | "showFirstAvailableDay" | "preferredTimeOptions" | "preferredTimeSchedule" | "preferredDateConfirmationText" | "firstPageInputType" | "showFirstPageMessage" | "serviceSelectionTitle" | "preferredTimeNotification"> {
    /**
     * It will not capture the lead and instead provide contact information.
     *
     * Defaults to false.
     */
    captureLead?: boolean;
    /**
     * It can take preferred time for an appointment, without confirming if the time is available through an FSM.
     */
    enablePreferredTime?: boolean;
    /**
     * Form Widget channel only, it will enable scheduling within the form.  Otherwise the form widget will simply act as a contact us form.
     *
     */
    enableFormScheduling?: boolean;
    /**
     * Optional place IDs to look up information about the business
     */
    places?: {
        placeId?: string;
    }[];
    /**
     * Optional PlaceService, used for testing, defaults to GooglePlaceService.
     */
    placeService?: PlacesService;
    /**
     * Information related to lead capture.
     */
    capture: ContactCaptureBlueprint;
    /**
     * Default is PROGRAMMATIC, setting to GENERATIVE_AI will use the response the LLM created.
     */
    responses?: "GENERATIVE_AI" | "PROGRAMMATIC";
    /**
     * Use the chat response when it is a HelpWith response, this can lead to better transitions.
     */
    useChatResponse?: boolean;
    /**
     * The form descriptions for the form widget.
     *
     * You must also set CAPTURE_MAIN_FORM
     */
    forms?: MultistepForm[];
    /**
     * The name of the "main" capture form
     */
    CAPTURE_MAIN_FORM?: string;
    /**
     * Extra flags for the CRM (the handler doesn't care - just passes on)
     */
    crmFlags?: object;
    /**
     * Optional availability settings used when calling CRMService.getAvailability() and getJobType().
     *
     * By the time this handler runs, stentor-api has already deep-merged the app-level availability
     * settings with this handler's own overrides, so this is the effective, resolved object — a
     * campaign widget's forceAvailabilityClass / jobTypeClasses layered over the account defaults.
     */
    availabilitySettings?: CrmServiceAvailabilitySettings;
    /**
     * The app takes its booking availability from the Availability API engine (stentor-api#6961).
     *
     * Set by stentor-api from a per-app switch, off by default. When on, CRMService.getAvailability()
     * answers for every date from today to `range.end`, with each open date's arrival windows as
     * timeSlots and each closed date unavailable, so the form widget is told to apply no busy-day
     * rules of its own and to take its days, windows and horizon from this answer.
     */
    availabilityFromEngine?: boolean;
    /**
     * Hands the visitor off to a third-party booking widget after the lead is captured
     * (form-widget channel only). The partner widget performs its own booking submission
     * into the partner's system; we do NOT deliver the lead to the partner and make no
     * second submission. See #671.
     */
    externalBooking?: ExternalBookingData;
}

/**
 * Configures a third-party booking-widget handoff. Authored as JSON in Studio, so every
 * field is documented. Only CostGuide / Contractor Appointments ("costguide") is supported today.
 */
export interface ExternalBookingData {
    /**
     * Turns the handoff on. When false/unset, form generation and the submit response are
     * unchanged from a normal contact-capture form.
     */
    enabled?: boolean;
    /**
     * Provider key. Only "costguide" is supported today.
     */
    provider: "costguide";
    /**
     * Name of the generated form step that hosts the handoff widget. Defaults to "book_appointment".
     */
    stepName?: string;
    /**
     * Partner-issued advertiser id.
     */
    advertiserId: number;
    /**
     * Partner-issued campaign id.
     */
    campaignId: string;
    /**
     * Partner-issued campaign key.
     */
    campaignKey: string;
    /**
     * The partner trades this contractor accepts, from `COSTGUIDE_TRADES`. Constrains
     * classification: with an allow list, a roofer can never be handed a pest-control booking.
     *
     * Exactly one entry means there is nothing to decide and no classification is attempted.
     * Entries that are not real CostGuide trades are ignored.
     */
    allowedTrades?: string[];
    /**
     * Trade used when classification does not land -- no allow list to classify within, low
     * confidence, or the classifier was unavailable. When neither a classified trade nor this
     * default resolves, the handoff is omitted rather than sent with a bad trade.
     *
     * Must itself be a real CostGuide trade; anything else is ignored.
     */
    defaultTrade?: string;
    /**
     * Enquiries that must never reach the booking partner, and what to tell the homeowner.
     *
     * A cancellation or a spam submission cannot become an appointment, so the partner script is
     * not loaded for them -- the homeowner lands on a plain message instead. Seen on 2026-09-23:
     * a "Cancel appointment" message classified as a roofing support request and was sent into
     * the partner's booking form, where nothing sensible could happen.
     *
     * `types` defaults to cancellation and spam; an empty array means send everything through.
     * Valid values: booking, cancellation, support, spam, other. A booking is never diverted.
     */
    unsupportedEnquiry?: {
        readonly types?: string[];
        /** Step title. */
        readonly title?: string;
        /** Bold first line. */
        readonly heading?: string;
        /** The explanation underneath. Word it for the business -- point them at a phone number or a page. */
        readonly body?: string;
    };
}

export interface ContactCaptureBlueprint
    extends Pick<FormResponseProps, "disclaimer" | "messageDescription" | "messageMaxLength" | "serviceOptions"> {
    /**
     * The items to capture from the user.
     */
    data: DataDescriptorBase[];
    /**
     * Autocomplete parameters for any address fields.
     */
    addressAutocompleteParams?: AddressAutocompleteParameters;
    /**
     * Optional service area to restrict the capture to a certain area.
     *
     * If provided, the user will be told they are outside the service area if they provide a zip code that is not in the whitelist.  They will not be able to proceed with the capture.
     */
    serviceArea?: {
        /**
         * Whitelist of zip codes within the service area.
         *
         * Supports also zip code masks with asterisks, e.g. "12345", "1234*", "123*5", "12*45".
         */
        zipCodes?: string[];
    };
}

/**
 * What the chat says after a visitor picks one of a field's `enums`.
 */
export interface EnumReply {
    /** One of the field's `enums` */
    value: string;
    reply: string;
}

/**
 * The choices of a selection, drawn by the chat widget as a list to pick from. Picking sends the
 * titles as the visitor's message, so a channel that does not draw it can still be answered by typing.
 */
export interface ChoicesDisplay {
    type: "CHOICES";
    /** The field the choices answer, named as the form names it */
    name: string;
    /** They can pick more than one */
    multiple: boolean;
    items: { title: string }[];
}

export interface DataDescriptorBase {
    /**
     * The tag matching to the response that will be used to ask for this data.
     *
     * This is for chat channels only.
     */
    questionContentKey: string;
    /**
     * Type of information to be gathered
     */
    type: ContactDataType;
    /**
     * Possible values to ask of the user
     *
     * For example, which service are you interested in: Roofing, Gutters
     */
    enums?: string[];
    /**
     * What the chat says when a visitor picks a value, before its next question. Values without
     * one go straight to the next question. Supported on type "SELECTION".
     */
    enumReplies?: EnumReply[];
    /**
     * The name of the slot to pull the data from.
     */
    slotName?: string;
    /**
     * When true, if the slotName is not found or doesn't exist, it will just accept the user's
     * raw query input.
     */
    acceptAnyInput?: boolean;
    /**
     * If the data is required.  If not required and the user says no, we will skip it.
     *
     * For example, if you ask for both phone and email, you can just require one.
     */
    required?: boolean;
    /**
     * What the form calls the field: the label on an input, the heading over a selection or the
     * message box. Defaults to the standard label for the type (`DEFAULT_FIELD_LABELS`).
     */
    title?: string;
    /**
     * What the chat asks for this field. It wins over the response tagged `questionContentKey`.
     */
    question?: string;
    /**
     * On certain fields types, this will determine if they can select just one or more than one.  Supported on type "SELECTION".
     *
     * When true they pick one. Otherwise they can pick several, on the form and in chat.
     */
    radio?: boolean;
    /**
     * Is the value being collected or not
     */
    active?: boolean;
    /**
     * If the data is only asked for a certain channels, by default it is "ALL"
     */
    channel?: "CHAT" | "FORM" | "ALL";
    /**
     * Autocomplete parameters for address fields.
     * This will override the capture-level addressAutocompleteParams for this specific field.
     */
    mapsUrlQueryParams?: AddressAutocompleteParameters;
    /**
     * For address fields: when true, the form only accepts an address picked from the
     * autocomplete suggestions; free-text entry is not allowed. Defaults to free text.
     */
    requireSelection?: boolean;
}

export interface DataDescriptorRuntime extends DataDescriptorBase {
    /**
     * The value collected from the user
     */
    collectedValue?: string;
    /**
     * Did the user refuse to answer the question.
     */
    userSkipped?: boolean;
    /**
     * The type of refusal if user skipped providing information
     */
    refusalType?: "privacy" | "not_interested" | "will_contact_them" | "prefers_other_method" | "other";
    /**
     * Validation confidence level from X-NLU
     */
    validationConfidence?: "high" | "medium" | "low";
    /**
     * They answered a selection with something that is not one of its choices, and were asked again.
     */
    unmatchedAnswer?: boolean;
}

export interface CaptureRuntimeData {
    data: DataDescriptorRuntime[];
    lastModifiedMs?: number;
}
