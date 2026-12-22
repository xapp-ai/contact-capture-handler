/*! Copyright (c) 2024, XAPP AI */
import { log } from "stentor-logger";
import type {
    FormChipsInput,
    FormDropdownInput,
    FormField,
    FormFieldTextAddressInput,
    FormStep,
    FormTextInput,
    MultistepForm,
    Response,
    SelectableItem,
    TimeSlotSchedule,
} from "stentor-models";
import { capitalize, existsAndNotEmpty } from "stentor-utils";

import { ContactCaptureData, ContactCaptureService, ContactDataType, DataDescriptorBase } from "../../data";
import { isFormDateInput } from "../../guards";
import { applyExternalBookingHandoff } from "./externalBooking";

export const CONTACT_METHOD_GROUP = "contact_method";
export const CONTACT_METHOD_ERROR = "Please provide either a phone number or email address";

// THE DEFAULT CHIPS
export const DEFAULT_SERVICE_CHIP_ITEMS: ContactCaptureService[] = [
    {
        id: "schedule_visit",
        label: "Schedule Visit",
        requiresDate: true,
    },
    {
        id: "get_quote",
        label: "Get Quote",
        requiresDate: false,
    },
    {
        id: "contact_us",
        label: "Contact Us",
        requiresDate: false,
    },
];

/**
 * Default maximum character length for message/textarea fields.
 */
export const DEFAULT_MESSAGE_MAX_LENGTH = 1500;

/**
 * Default preferred time options for scheduling forms.
 */
export const DEFAULT_PREFERRED_TIME_ITEMS: SelectableItem[] = [
    {
        id: "first_available",
        label: "First Available Time",
    },
    {
        id: "morning",
        label: "Morning",
        startTime: "08:00",
        endTime: "12:00",
    },
    {
        id: "afternoon",
        label: "Afternoon",
        startTime: "12:00",
        endTime: "17:00",
    },
];

export const DEFAULT_CONTACT_FIELDS: FormField[] = [
    {
        name: "full_name",
        label: "Name",
        type: "TEXT",
        placeholder: "Full Name",
        mandatory: true,
        maxLength: 100,
    },
    {
        format: "PHONE",
        name: "phone",
        label: "Phone",
        placeholder: "Your 10 digit phone number",
        type: "TEXT",
        mandatoryGroup: CONTACT_METHOD_GROUP,
        mandatoryError: CONTACT_METHOD_ERROR,
        maxLength: 15,
    },
    {
        format: "EMAIL",
        name: "email",
        label: "Email",
        placeholder: "Your email address",
        type: "TEXT",
        mandatoryGroup: CONTACT_METHOD_GROUP,
        mandatoryError: CONTACT_METHOD_ERROR,
        maxLength: 254,
    },
    {
        format: "ZIP_CODE",
        name: "zip",
        label: "Zip Code",
        placeholder: "Your zip code",
        type: "TEXT",
        mandatory: true,
        maxLength: 10,
    },
];

/**
 * What the form calls each field when the business has not set a `title` for it.
 *
 * The message box is not listed: its heading depends on the form (`MESSAGE_TITLE`,
 * `CONTACT_MESSAGE_TITLE`).
 */
export const DEFAULT_FIELD_LABELS: Readonly<Partial<Record<ContactDataType, string>>> = {
    FULL_NAME: "Name",
    FIRST_NAME: "First Name",
    LAST_NAME: "Last Name",
    PHONE: "Phone",
    EMAIL: "Email",
    ZIP: "Zip Code",
    ADDRESS: "Address",
    COMPANY: "Company",
    ORGANIZATION: "Organization",
    SELECTION: "Select an option",
};

export interface FieldSettings {
    required?: boolean;
}

/**
 * Sanitizes a service ID to be safely used in conditionals.
 * Removes potentially dangerous characters that could break JavaScript evaluation.
 * @param id - The service ID to sanitize
 * @returns Sanitized service ID safe for use in conditionals
 */
function sanitizeServiceId(id: string): string {
    // Only allow alphanumeric characters, underscores, and hyphens
    // This prevents injection of quotes, parentheses, or other special characters
    return id.replace(/[^a-zA-Z0-9_-]/g, "");
}

export interface FormResponseProps {
    /**
     * Enables preferred time form
     */
    enablePreferredTime?: boolean;
    /**
     * Name of the form to return
     */
    formName?: string;
    /**
     * Optional disclaimer to show before submitting the form.
     */
    disclaimer?: {
        text: string;
        requireAccepted?: boolean;
    };
    /**
     * Optional services that will be displayed to the user in the form widget.
     *
     * For example: "Get Quote", "Request HVAC Service", "Schedule Appointment"
     */
    serviceOptions?: ContactCaptureService[];
    /**
     * Optional header overrides for the fallback form
     */
    headerOverrides?: string[];
    /**
     * Optional message description to help people leave meaningful messages
     */
    messageDescription?: string;
    /**
     * Maximum character length for message/textarea fields.
     *
     * This applies to:
     * - The message field in contact-only forms
     * - The message field in preferred time forms (first page)
     * - The help_type dropdown field when using `firstPageInputType: "dropdown"`
     *
     * @default 1500
     * @example
     * // Allow longer messages
     * { messageMaxLength: 3000 }
     * @example
     * // Restrict to shorter messages
     * { messageMaxLength: 500 }
     */
    messageMaxLength?: number;
    /**
     * Is there a preselected service
     */
    service?: string;
    /**
     * The fields to capture
     */
    fields?: DataDescriptorBase[];
    /**
     * Controls the 'First Available Date' chip on the preferred time form.
     *
     * - undefined (default) or true: chip is hidden; dateTime is mandatory with no mandatoryGroup.
     * - false: chip is shown; dateTime uses a mandatoryGroup so either a date or the chip is required.
     *
     * Existing handlers that do not set this field will get the hidden-by-default behavior.
     *
     * @deprecated Prefer the positively-named {@link showFirstAvailableDay}. When both are set,
     * `showFirstAvailableDay` wins.
     */
    turnOffFirstAvailableDay?: boolean;
    /**
     * Positively-named control for the 'First Available Date' chip on the preferred time form.
     *
     * - true: chip is shown; dateTime uses a mandatoryGroup so either a date or the chip is required.
     * - false: chip is hidden; dateTime is mandatory with no mandatoryGroup.
     * - undefined (default): fall back to {@link turnOffFirstAvailableDay}, which itself defaults to hidden.
     *
     * Preferred over `turnOffFirstAvailableDay` to avoid the double-negative read at call sites.
     */
    showFirstAvailableDay?: boolean;
    /**
     * Custom options for the preferred time field. Replaces the default items
     * (First Available Time, Morning, Afternoon) with user-defined options.
     */
    preferredTimeOptions?: SelectableItem[];
    /**
     * Schedule describing which appointment times the preferred time step offers.
     *
     * When set, the preferred time step swaps the `preferred_time` chips and the separate
     * preferred date field for a single `DATETIME` field, also named `preferred_time`, that
     * carries this schedule so the widget can generate the slots client side.
     *
     * Mutually exclusive with {@link preferredTimeOptions} — when both are supplied the schedule
     * wins and the options are ignored.
     */
    preferredTimeSchedule?: TimeSlotSchedule;
    /**
     * Custom confirmation text for the preferred date/time selection.
     * If provided, replaces the default text shown in the preferred_time_confirmation_message field.
     */
    preferredDateConfirmationText?: string;
    /**
     * Controls the input type for the service selection on the first page of the fallback form.
     *
     * - `"chips"` (default): Displays service options as interactive chip buttons
     * - `"dropdown"`: Displays service options as a dropdown/select field
     *
     * This only affects the first step (service_request) of forms with enablePreferredTime=true.
     *
     * @default "chips"
     * @example
     * // Use dropdown instead of chips for service selection
     * { firstPageInputType: "dropdown" }
     */
    firstPageInputType?: "chips" | "dropdown";
    /**
     * Controls whether the message textarea field is displayed on the first page of the fallback form.
     *
     * When set to `false`, the message field will be hidden from the first page (service_request step).
     * This is useful when you want a simpler first page with just service selection.
     *
     * Note: This only affects the first step of forms with enablePreferredTime=true.
     * For contact-only forms (enablePreferredTime=false), the message field is always displayed
     * as it's a core part of the single-step contact form.
     *
     * @default true
     * @example
     * // Hide message field on first page
     * { showFirstPageMessage: false }
     */
    showFirstPageMessage?: boolean;
    /**
     * Custom title/question text for the service selection field on the first page.
     *
     * This text appears as the title/prompt above the chips or dropdown selection field
     * where users select which service they need help with.
     *
     * This only affects the first step (service_request) of forms with enablePreferredTime=true.
     *
     * @default "What can we help you with?"
     * @example
     * // Customize the service selection prompt
     * { serviceSelectionTitle: "How can we assist you today?" }
     * @example
     * // Use a more specific prompt
     * { serviceSelectionTitle: "What type of service do you need?" }
     */
    serviceSelectionTitle?: string;
    /**
     * Optional notification message to display at the top of the preferred time selection page.
     *
     * This notification appears as a highlighted card with special styling to draw attention.
     * Useful for communicating important information like emergency contact numbers,
     * special instructions, or time-sensitive notices.
     *
     * Only appears on the preferred_time step when enablePreferredTime=true.
     *
     * @example
     * // Add emergency contact notification
     * { preferredTimeNotification: "For emergency service, please call 1-800-555-0100" }
     * @example
     * // Add general notice
     * { preferredTimeNotification: "Note: Appointments are subject to technician availability" }
     */
    preferredTimeNotification?: string;
}

/** The heading over the request message, asked the way a person would. */
export const MESSAGE_TITLE = "What's going on?";
/** The heading over the message on the contact-only form, which is not always a service request. */
export const CONTACT_MESSAGE_TITLE = "How can we help?";
export const MESSAGE_PLACEHOLDER = "e.g. What's happening, where in the house, and when it started.";

/**
 * Get a simple contact us form.
 *
 * @returns
 */
export function getContactFormFallback(data: ContactCaptureData, props: FormResponseProps): MultistepForm {
    // Create a merged configuration object without mutating the input props
    // Props take precedence over data - only apply data values if props don't have them
    const mergedProps: FormResponseProps = {
        ...(typeof data.enablePreferredTime === "boolean" && { enablePreferredTime: data.enablePreferredTime }),
        ...(typeof data.turnOffFirstAvailableDay === "boolean" && {
            turnOffFirstAvailableDay: data.turnOffFirstAvailableDay,
        }),
        ...(typeof data.showFirstAvailableDay === "boolean" && {
            showFirstAvailableDay: data.showFirstAvailableDay,
        }),
        ...(existsAndNotEmpty(data.preferredTimeOptions) && { preferredTimeOptions: data.preferredTimeOptions }),
        ...(data.preferredTimeSchedule && { preferredTimeSchedule: data.preferredTimeSchedule }),
        ...(data.preferredDateConfirmationText && {
            preferredDateConfirmationText: data.preferredDateConfirmationText,
        }),
        ...(data.firstPageInputType && { firstPageInputType: data.firstPageInputType }),
        ...(typeof data.showFirstPageMessage === "boolean" && { showFirstPageMessage: data.showFirstPageMessage }),
        ...(data.serviceSelectionTitle && { serviceSelectionTitle: data.serviceSelectionTitle }),
        ...(data.preferredTimeNotification && { preferredTimeNotification: data.preferredTimeNotification }),
        ...(existsAndNotEmpty(data.capture?.serviceOptions) && { serviceOptions: data.capture.serviceOptions }),
        ...(data.capture?.messageDescription && { messageDescription: data.capture.messageDescription }),
        ...(typeof data.capture?.messageMaxLength === "number" && { messageMaxLength: data.capture.messageMaxLength }),
        ...(data.capture?.disclaimer && { disclaimer: data.capture.disclaimer }),
        ...props, // Props override data
    };

    // An explicit `undefined` on props would otherwise clobber a boolean from
    // data (the spread copies own keys regardless of value). For the
    // chip-visibility flags this matters more under the new hidden-by-default
    // semantics, so restore data when props' value is not a boolean.
    if (typeof props.turnOffFirstAvailableDay !== "boolean" && typeof data.turnOffFirstAvailableDay === "boolean") {
        mergedProps.turnOffFirstAvailableDay = data.turnOffFirstAvailableDay;
    }
    if (typeof props.showFirstAvailableDay !== "boolean" && typeof data.showFirstAvailableDay === "boolean") {
        mergedProps.showFirstAvailableDay = data.showFirstAvailableDay;
    }

    // Use mergedProps instead of props throughout the rest of the function
    props = mergedProps;

    const serviceSelectionTitle = props.serviceSelectionTitle || "What can we help you with?";

    // Each label is the step's heading: the widget draws it beside "Step 1 of 3" (`progress:
    // "labels"`), and the steps draw no second heading under it.
    const PREFERRED_TIME_HEADER = [
        {
            step: "service_request",
            label: serviceSelectionTitle,
        },
        {
            step: "contact_info",
            label: "Contact information",
        },
        {
            step: "preferred_time",
            label: "Preferred date",
        },
        {
            step: "confirmation",
            label: "Review",
        },
        {
            step: "thank_you",
            label: "Request Submitted",
        },
    ];

    let chips: SelectableItem[] = [...DEFAULT_SERVICE_CHIP_ITEMS];

    // let contactUsChip = "contact_us";

    if (existsAndNotEmpty(props.serviceOptions)) {
        chips = props.serviceOptions;
    }

    if (props?.service) {
        // Sanitize the service ID to ensure it only contains safe characters
        const sanitizedServiceId = sanitizeServiceId(props.service);

        // see if it is already in the items, match by id
        const found = chips.findIndex((item) => item.id === sanitizedServiceId);

        if (found >= 0) {
            // if found, set it to selected
            chips[found].selected = true;
        } else {
            // add it to the items
            // we need to replace _ with space
            // and capitalize first letter of each word
            const serviceRaw = sanitizedServiceId.replace(/_/g, " ");
            // split by words and capitalize and recombine
            const service = serviceRaw
                .split(" ")
                .map((word) => capitalize(word))
                .join(" ");

            chips.unshift({
                id: sanitizedServiceId,
                label: service,
                selected: true,
            });
        }
    }

    // we display this on the first page
    let requiredMessage = true;
    let messageTitle: string | undefined;

    // Setup the contact information capture
    let CONTACT_FIELDS: FormField[] = [...DEFAULT_CONTACT_FIELDS];

    // see if we have any data fields and override the defaults
    if (existsAndNotEmpty(data.capture?.data)) {
        // first filter to make sure we only adding ones meant for form
        // and are active
        // IMPORTANT: We must explicitly check for `active === true` because:
        // - If active is true → included ✓
        // - If active is false → excluded ✓
        // - If active is undefined (not set) → excluded ✓
        // Using `!== false` would incorrectly include fields where active is undefined
        const dataFields = data.capture.data.filter((dataItem) => {
            return dataItem.channel !== "CHAT" && dataItem.active === true;
        });

        CONTACT_FIELDS = [];

        // find full_name, email, phone, address
        // message is already included by default
        dataFields.forEach((dataField) => {
            // The business's own words for the field
            const title = dataField.title?.trim();
            // default and will build depending on data
            const field: FormField = {
                name: dataField.slotName,
                label: capitalize(dataField.slotName),
                type: "TEXT",
                mandatory: dataField.required,
            };

            // Handle name fields (full_name, first_name, last_name)

            if (dataField.slotName === "full_name" || dataField.slotName === "name" || dataField.type === "FULL_NAME") {
                const namefield: FormTextInput = {
                    ...field,
                    name: "full_name",
                    multiline: false,
                    label: title || DEFAULT_FIELD_LABELS.FULL_NAME,
                    placeholder: "Your full name",
                    mandatory: dataField.required !== false, // default to true unless explicitly false
                    maxLength: 100,
                };
                CONTACT_FIELDS.push(namefield);
            } else if (dataField.slotName === "first_name" || dataField.type === "FIRST_NAME") {
                const firstNameField: FormTextInput = {
                    ...field,
                    name: "first_name",
                    multiline: false,
                    label: title || DEFAULT_FIELD_LABELS.FIRST_NAME,
                    placeholder: "Your first name",
                    mandatory: dataField.required !== false, // default to true unless explicitly false
                    maxLength: 50,
                };
                CONTACT_FIELDS.push(firstNameField);
            } else if (dataField.slotName === "last_name" || dataField.type === "LAST_NAME") {
                const lastNameField: FormTextInput = {
                    ...field,
                    name: "last_name",
                    multiline: false,
                    label: title || DEFAULT_FIELD_LABELS.LAST_NAME,
                    placeholder: "Your last name",
                    mandatory: dataField.required !== false, // default to true unless explicitly false
                    maxLength: 50,
                };
                CONTACT_FIELDS.push(lastNameField);
                // Contact fields below default to optional (required === true) unlike name fields
                // above which default to required (required !== false), since at least one name
                // field is always enforced separately.
            } else if (dataField.slotName === "email" || dataField.type === "EMAIL") {
                const emailField: FormTextInput = {
                    ...field,
                    name: "email",
                    label: title || DEFAULT_FIELD_LABELS.EMAIL,
                    format: "EMAIL",
                    placeholder: "Your email address",
                    mandatory: dataField.required === true,
                    maxLength: 254,
                };
                CONTACT_FIELDS.push(emailField);
            } else if (dataField.slotName === "phone" || dataField.type === "PHONE") {
                const phoneField: FormTextInput = {
                    ...field,
                    name: "phone",
                    label: title || DEFAULT_FIELD_LABELS.PHONE,
                    format: "PHONE",
                    placeholder: "Your phone number we can best reach you on",
                    mandatory: dataField.required === true,
                    maxLength: 15,
                };
                CONTACT_FIELDS.push(phoneField);
            } else if (dataField.slotName === "zip" || dataField.type === "ZIP") {
                const zipField: FormTextInput = {
                    ...field,
                    name: "zip",
                    label: title || DEFAULT_FIELD_LABELS.ZIP,
                    format: "ZIP_CODE",
                    placeholder: "Your zip code",
                    mandatory: dataField.required === true,
                    maxLength: 10,
                };
                CONTACT_FIELDS.push(zipField);
            } else if (dataField.slotName === "address" || dataField.type === "ADDRESS") {
                const addressField: FormFieldTextAddressInput = {
                    ...field,
                    name: "address",
                    label: title || DEFAULT_FIELD_LABELS.ADDRESS,
                    format: "ADDRESS",
                    mandatory: dataField.required === true,
                    mapsBaseUrl: "https://api.xapp.ai",
                    maxLength: 500,
                };
                // Check for mapsUrlQueryParams on the dataField first, then fall back to capture-level config
                if (dataField.mapsUrlQueryParams) {
                    addressField.mapsUrlQueryParams = dataField.mapsUrlQueryParams;
                } else if (data.capture?.addressAutocompleteParams) {
                    addressField.mapsUrlQueryParams = data.capture.addressAutocompleteParams;
                }
                if (typeof dataField.requireSelection === "boolean") {
                    addressField.requireSelection = dataField.requireSelection;
                }
                CONTACT_FIELDS.push(addressField);
            } else if (dataField.slotName === "message" || dataField.type === "MESSAGE") {
                if (typeof dataField.required === "boolean") {
                    requiredMessage = dataField.required;
                }
                messageTitle = title;
            } else if (dataField.slotName === "company" || dataField.type === "COMPANY") {
                const companyField: FormTextInput = {
                    ...field,
                    name: "company",
                    label: title || DEFAULT_FIELD_LABELS.COMPANY,
                    placeholder: "Your company name",
                    mandatory: dataField.required === true,
                    maxLength: 100,
                };
                CONTACT_FIELDS.push(companyField);
            } else if (dataField.slotName === "organization" || dataField.type === "ORGANIZATION") {
                const organizationField: FormTextInput = {
                    ...field,
                    name: "organization",
                    label: title || DEFAULT_FIELD_LABELS.ORGANIZATION,
                    placeholder: "Your organization name",
                    mandatory: dataField.required === true,
                    maxLength: 100,
                };
                CONTACT_FIELDS.push(organizationField);
            } else if (dataField.slotName === "selection" || dataField.type === "SELECTION") {
                const selectionField: FormChipsInput = {
                    type: "CHIPS",
                    name: "selection",
                    radio: dataField.radio || false,
                    title: title || DEFAULT_FIELD_LABELS.SELECTION,
                    mandatory: dataField.required || false,
                    items: [],
                };

                // go through the enums on the dataField and make items
                (dataField.enums || [])?.forEach((enumOption) => {
                    selectionField.items.push({
                        label: enumOption,
                        id: enumOption.toUpperCase(),
                    });
                });

                CONTACT_FIELDS.push(selectionField);
            }
        });

        // When both phone and email are present but neither is individually mandatory,
        // apply mandatoryGroup so the form requires at least one contact method.
        // When only one contact method is present, it keeps whatever mandatory value
        // was set from capture.data (no group needed for a single field).
        const phoneField = CONTACT_FIELDS.find((f) => f.name === "phone") as FormTextInput | undefined;
        const emailField = CONTACT_FIELDS.find((f) => f.name === "email") as FormTextInput | undefined;

        if (phoneField && emailField && !phoneField.mandatory && !emailField.mandatory) {
            phoneField.mandatoryGroup = CONTACT_METHOD_GROUP;
            phoneField.mandatoryError = CONTACT_METHOD_ERROR;
            emailField.mandatoryGroup = CONTACT_METHOD_GROUP;
            emailField.mandatoryError = CONTACT_METHOD_ERROR;
        }
    }

    // find index of name field(s)
    // Support both full_name OR first_name+last_name patterns
    let nameFieldIndex = CONTACT_FIELDS.findIndex((field) => field.name === "full_name");
    const firstNameFieldIndex = CONTACT_FIELDS.findIndex((field) => field.name === "first_name");
    const lastNameFieldIndex = CONTACT_FIELDS.findIndex((field) => field.name === "last_name");
    const hasFirstAndLastName = firstNameFieldIndex >= 0 && lastNameFieldIndex >= 0;

    if (nameFieldIndex < 0 && !hasFirstAndLastName) {
        // add a default name field only if we don't have full_name or first_name+last_name
        CONTACT_FIELDS.unshift({
            name: "full_name",
            label: "Name",
            type: "TEXT",
            placeholder: "Your full name",
            mandatory: true,
            maxLength: 100,
        });

        nameFieldIndex = 0;
    }

    // Ensure at least one name field is mandatory
    // This handles cases where all name fields have required: false
    const nameFields = CONTACT_FIELDS.filter(
        (f) => f.name === "full_name" || f.name === "first_name" || f.name === "last_name",
    );
    const hasRequiredName = nameFields.some((f) => f.mandatory === true);

    if (nameFields.length > 0 && !hasRequiredName) {
        // Make one name field mandatory with explicit priority: first_name > full_name > last_name
        const priorityField =
            nameFields.find((f) => f.name === "first_name") ||
            nameFields.find((f) => f.name === "full_name") ||
            nameFields[0];
        priorityField.mandatory = true;
    }

    let phoneFieldIndex = CONTACT_FIELDS.findIndex((field) => field.name === "phone");

    const emailFieldIndex = CONTACT_FIELDS.findIndex((field) => field.name === "email");

    // make sure we have either phone or email
    if (phoneFieldIndex < 0 && emailFieldIndex < 0) {
        // add a default phone field
        CONTACT_FIELDS.push({
            format: "PHONE",
            name: "phone",
            label: "Phone",
            placeholder: "Your 10 digit phone number",
            type: "TEXT",
            mandatory: true,
            maxLength: 15,
        });

        phoneFieldIndex = CONTACT_FIELDS.length - 1;
    }

    // if we have the autocomplete suggestions and the params, append them
    if (data.capture?.addressAutocompleteParams) {
        // loop through the fields and find the ADDRESS field
        // and append them only if not already set
        CONTACT_FIELDS.forEach((field) => {
            if (field.name === "address") {
                const addressField = field as FormFieldTextAddressInput;
                // Only set if not already set at field level
                if (!addressField.mapsUrlQueryParams) {
                    addressField.mapsUrlQueryParams = data.capture.addressAutocompleteParams;
                }
            }
        });
    }

    // figure out a preferred time conditional based on the service options (or defaults)
    // chips already contains either props.serviceOptions or DEFAULT_SERVICE_CHIP_ITEMS
    let preferredTimeConditional = "false";

    const servicesRequiringDate = (chips as ContactCaptureService[]).filter((service) => service.requiresDate);

    if (servicesRequiringDate.length === chips.length) {
        // All services require a date, always show preferred time
        preferredTimeConditional = "true";
    } else if (servicesRequiringDate.length === 0) {
        // No services require a date, never show preferred time
        preferredTimeConditional = "false";
    } else {
        preferredTimeConditional = servicesRequiringDate
            .map((service) => {
                // Sanitize the chip ID to prevent injection attacks in the conditional
                const sanitizedId = sanitizeServiceId(service.id);
                return `help_type.includes('${sanitizedId}')`;
            })
            .join(" || ");
    }

    // Label for the contact_info step's "Next" button. The preferred_time step only
    // reliably follows when every service requires a date; when none do, review is
    // next. When it's a mix, whether preferred_time shows depends on the service the
    // visitor picked, so we leave the default "Next" label rather than guess wrong.
    //
    // Additionally, when a serviceArea zip check will be inserted, the next step is
    // no longer guaranteed (visitors outside the service area see the out_of_service_area
    // interstitial), so we fall back to the default "Next" label in that case too.
    const hasZipOrAddressField = CONTACT_FIELDS.some((field) => {
        return (
            field.name.toLowerCase() === "zip" ||
            (field.name.toLowerCase() === "address" && (field as FormFieldTextAddressInput).format === "ADDRESS")
        );
    });
    const willInsertServiceAreaCheck = hasZipOrAddressField && existsAndNotEmpty(data?.capture?.serviceArea?.zipCodes);

    let contactInfoNextLabel: string | undefined;
    if (willInsertServiceAreaCheck) {
        // Fall back to default "Next" when service area check will be inserted
        contactInfoNextLabel = undefined;
    } else if (preferredTimeConditional === "true") {
        contactInfoNextLabel = "Next: Preferred Date →";
    } else if (preferredTimeConditional === "false") {
        contactInfoNextLabel = "Next: Review →";
    }

    // Set out on the left, as a list the visitor reads down: a centred column of short lines
    // did not line up with anything else on the form.
    const confirmationFields: FormField[] = [
        {
            name: "confirmation_card0",
            variant: "h6",
            style: {
                fontStyle: "normal",
                fontWeight: "bold",
            },
            text: "#{help_type} Request",
            type: "CARD",
            align: "left",
        },
        {
            name: "confirmation_card_data_and_time_preference",
            variant: "body1",
            condition: "(!!dateTime || !!preferred_date) || preferred_time?.length > 0",
            style: {
                fontStyle: "normal",
                fontWeight: "bold",
            },
            text: "Date & Time Preference",
            type: "CARD",
            align: "left",
        },
        {
            name: "confirmation_card1_display_date_with_preferred_time",
            variant: "body1",
            condition: "!!dateTime && preferred_time?.length > 0",
            text: "#{dateTime}, #{preferred_time}",
            type: "CARD",
            align: "left",
        },
        {
            name: "confirmation_card1_display_date_or_display",
            variant: "overline",
            condition: "!!dateTime && !!preferred_date && preferred_time?.length > 0",
            text: "or",
            type: "CARD",
            align: "left",
        },
        {
            name: "confirmation_card1_display_preferred_date_with_preferred_time",
            variant: "body1",
            condition: "!!preferred_date && preferred_time?.length > 0",
            text: "#{preferred_date}, #{preferred_time}",
            type: "CARD",
            align: "left",
        },
        {
            name: "confirmation_card_details",
            variant: "body1",
            text: "Contact Information",
            style: {
                fontStyle: "normal",
                fontWeight: "bold",
            },
            condition: "!!message || !!address || !!phone || !!email || !!zip",
            type: "CARD",
            align: "left",
        },
        {
            name: "confirmation_card_name",
            variant: "body1",
            text: "#{full_name}",
            condition: "!!full_name && !first_name && !last_name",
            type: "CARD",
            align: "left",
        },
        {
            name: "confirmation_card_name_split",
            variant: "body1",
            text: "#{first_name} #{last_name}",
            condition: "!!first_name && !!last_name",
            type: "CARD",
            align: "left",
        },
        {
            name: "confirmation_card_address",
            variant: "body1",
            text: "#{address}",
            condition: "!!address",
            type: "CARD",
            align: "left",
        },
        {
            name: "confirmation_card_phone",
            variant: "body1",
            text: "#{phone}",
            condition: "!!phone",
            type: "CARD",
            align: "left",
        },
        {
            name: "confirmation_card_email",
            variant: "body1",
            text: "#{email}",
            condition: "!!email",
            type: "CARD",
            align: "left",
        },
        {
            name: "confirmation_card_zip",
            variant: "body1",
            text: "#{zip}",
            condition: "!!zip",
            type: "CARD",
            align: "left",
        },
        {
            name: "confirmation_card_request_details",
            variant: "body1",
            text: "Request Details",
            style: {
                fontStyle: "normal",
                fontWeight: "bold",
            },
            condition: "!!message",
            type: "CARD",
            align: "left",
        },
        {
            name: "confirmation_card_message",
            variant: "body1",
            text: "#{message}",
            condition: "!!message",
            style: {
                fontStyle: "italic",
            },
            type: "CARD",
            align: "left",
        },
        {
            name: "confirmation_card2_important",
            condition: "(!!dateTime || !!preferred_date) && preferred_time?.length > 0",
            text: "IMPORTANT",
            align: "left",
            type: "CARD",
            style: {
                marginTop: "15px",
                fontStyle: "normal",
                fontWeight: "bold",
            },
        },
        {
            name: "preferred_time_confirmation_message",
            condition: "(!!dateTime || !!preferred_date) && preferred_time?.length > 0",
            text:
                props.preferredDateConfirmationText ||
                "Someone from our team will contact you soon to confirm the date & time as well as additional details",
            type: "CARD",
            align: "left",
            variant: "caption",
            style: {
                fontWeight: "bold",
                fontSize: "0.8rem",
            },
        },
    ];

    // Add disclaimer fields if provided
    if (props.disclaimer) {
        confirmationFields.push({
            name: "confirmation_card3_disclaimer",
            //   condition: "!!help_type && !help_type.includes('contact_us')",
            text: "DISCLAIMER",
            align: "left",
            type: "CARD",
            style: {
                marginTop: "15px",
                fontStyle: "normal",
                fontWeight: "bold",
            },
        });
        confirmationFields.push({
            name: "confirmation_card3",
            //   condition: "!!help_type && !help_type.includes('contact_us')",
            text: props.disclaimer.text,
            type: "CARD",
            align: "left",
            style: {
                fontWeight: "bold",
                fontSize: "0.8rem",
            },
        });

        // Add consent checkbox if required
        if (props.disclaimer.requireAccepted) {
            confirmationFields.push({
                name: "consent_approval",
                //   condition: "!!help_type && !help_type.includes('contact_us')",
                type: "CHECK",
                items: [
                    {
                        id: "agreed",
                        label: "I agree",
                    },
                ],
                mandatory: true,
                mandatoryError: 'Please click "I agree" to submit your request.',
            });
        }
    }

    // Build the preferred_time step fields based on configuration
    const preferredTimeFields: FormField[] = [];

    // Add optional notification card if provided
    if (props.preferredTimeNotification) {
        preferredTimeFields.push({
            name: "preferred_time_notification",
            type: "CARD",
            text: props.preferredTimeNotification,
            variant: "body1",
            style: {
                backgroundColor: "#FFF3CD",
                border: "1px solid #FFE69C",
                borderRadius: "4px",
                padding: "12px 16px",
                marginBottom: "16px",
                fontWeight: "500",
                color: "#664D03",
            },
        });
    }

    if (props.preferredTimeSchedule) {
        // A schedule offers discrete slots, so a single DATETIME field owns both the date and the
        // time. The DATE field, the "First Available Date" chips, the "Preferred Time" header card
        // and the "we will confirm the time with you" disclaimer all belong to the chips
        // experience and would be wrong next to a slot picker.
        preferredTimeFields.push({
            name: "preferred_time",
            title: "Preferred date & time",
            type: "DATETIME",
            schedule: props.preferredTimeSchedule,
            // The review step reads #{preferred_date}, which the DATE field used to supply and
            // this field supplies now. Pin the name rather than leaning on the widget default.
            dateFieldName: "preferred_date",
            mandatory: true,
            mandatoryError: "Please select a date and time",
        });
    } else {
        // Resolve chip visibility. showFirstAvailableDay wins when set;
        // otherwise fall back to turnOffFirstAvailableDay (legacy, double-negative).
        // Default is hidden — only an explicit opt-in shows the chip.
        const showFirstAvailableDayChip =
            typeof props.showFirstAvailableDay === "boolean"
                ? props.showFirstAvailableDay
                : props.turnOffFirstAvailableDay === false;

        if (!showFirstAvailableDayChip) {
            preferredTimeFields.push({
                name: "dateTime",
                title: "Preferred date",
                type: "DATE",
                mandatory: true,
                mandatoryError: "Please select a date",
                // pass through busy day information
                defaultBusyDays: data.availabilitySettings?.defaultBusyDays,
            });
        } else {
            preferredTimeFields.push({
                name: "dateTime",
                title: "Preferred date",
                type: "DATE",
                mandatoryGroup: "date",
                mandatoryError: "Please select either a date or first available date",
                // pass through busy day information
                defaultBusyDays: data.availabilitySettings?.defaultBusyDays,
            });

            preferredTimeFields.push({
                name: "preferred_date",
                type: "CHIPS",
                label: "Preferred Date",
                style: {
                    fontWeight: "bold",
                },
                items: [
                    {
                        id: "first_available",
                        label: "First Available Date",
                    },
                ],
                mandatoryGroup: "date",
                mandatoryError: "Please select either a date or first available date",
            });
        }

        // Add time preference card
        preferredTimeFields.push({
            name: "card_time_preference",
            variant: "body1",
            style: {
                marginTop: "10px",
                fontWeight: "bold",
            },
            text: "Preferred Time",
            type: "CARD",
        });

        // Add preferred_time field with custom or default items
        const preferredTimeItems = existsAndNotEmpty(props.preferredTimeOptions)
            ? props.preferredTimeOptions
            : DEFAULT_PREFERRED_TIME_ITEMS;

        preferredTimeFields.push({
            name: "preferred_time",
            type: "CHIPS",
            label: "Preferred Time",
            style: {
                fontWeight: "bold",
            },
            items: preferredTimeItems,
            mandatory: true,
            radio: true,
        });

        // Add note card
        preferredTimeFields.push({
            name: "time_request_note_card",
            text: "These are only date and time preferences. Someone will confirm the date & time with you.",
            style: {
                fontStyle: "italic",
            },
            title: "Card",
            type: "CARD",
        });
    }

    // Build the service selection field based on firstPageInputType
    const messageMaxLength = props.messageMaxLength ?? DEFAULT_MESSAGE_MAX_LENGTH;
    const serviceSelectionField: FormChipsInput | FormDropdownInput =
        props.firstPageInputType === "dropdown"
            ? {
                  name: "help_type",
                  type: "DROPDOWN",
                  items: chips,
                  mandatory: true,
                  maxLength: messageMaxLength,
              }
            : {
                  name: "help_type",
                  title: serviceSelectionTitle,
                  type: "CHIPS",
                  items: chips,
                  mandatory: true,
                  radio: true,
              };

    // Build the first step fields array
    const firstStepFields: FormField[] = [serviceSelectionField];

    // Conditionally add message field based on showFirstPageMessage (defaults to true)
    if (props.showFirstPageMessage !== false) {
        firstStepFields.push({
            name: "message",
            title: messageTitle || MESSAGE_TITLE,
            // The business's own words on what to write. Without them the description is left to
            // the channel, which can name the business ("a real person at ... reads this").
            ...(props.messageDescription && { description: props.messageDescription }),
            placeholder: MESSAGE_PLACEHOLDER,
            // Channels that predate title/description draw the label inside the box.
            label: props.messageDescription || "Please provide us with more details about your request",
            rows: 6,
            type: "TEXT",
            multiline: true,
            mandatory: requiredMessage,
            maxLength: messageMaxLength,
        });
    }

    const PREFERRED_TIME_STEPS: FormStep[] = [
        {
            name: "service_request",
            nextAction: "next",
            nextLabel: "Next: Contact Info →",
            // Named by the header (serviceSelectionTitle), so no title of its own.
            fields: firstStepFields,
        },
        {
            name: "contact_info",
            nextAction: "next",
            // Named by the header ("Contact information").
            fields: CONTACT_FIELDS,
            ...(contactInfoNextLabel && { nextLabel: contactInfoNextLabel }),
        },
        {
            name: "preferred_time",
            nextAction: "submit",
            // Said plainly that the request is not sent yet: there is still the Review.
            nextLabel: "Review request",
            condition: preferredTimeConditional,
            fields: preferredTimeFields,
        },
        {
            final: true,
            name: "confirmation",
            nextLabel: "Submit",
            crmSubmit: true,
            nextAction: "submit",
            fields: confirmationFields,
            warnBeforeUnload: true,
        },
        {
            name: "thank_you",
            previousAction: "omit",
            nextAction: "omit",
            fields: [
                {
                    name: "thank_you_text",
                    // condition: "!!help_type.includes('contact_us')",
                    header: {
                        title: "Thank You",
                    },
                    text: "Thank you for your request. We will get back to you as soon as possible.",
                    type: "CARD",
                },
                /*
                {
                    name: "thank_you_text",
                    condition: "!help_type.includes('contact_us')",
                    header: {
                        title: "Thank You"
                    },
                    text: "Thank you for your request.  Someone will call you to confirm the time with you.",
                    type: "CARD"
                } */
            ],
        },
    ];

    // See if we have serviceArea on the capture blueprint data and we have either zip code or address input
    const hasZipCodeInput = CONTACT_FIELDS.some((field) => {
        return (
            field.name.toLowerCase() === "zip" ||
            (field.name.toLowerCase() === "address" && (field as FormFieldTextAddressInput).format === "ADDRESS")
        );
    });

    if (hasZipCodeInput && existsAndNotEmpty(data?.capture?.serviceArea?.zipCodes)) {
        // create the zip code string, which is just a comma separated list of zip codes
        const zip = data.capture.serviceArea.zipCodes;

        // insert a step at index 2
        PREFERRED_TIME_STEPS.splice(2, 0, {
            name: "out_of_service_area",
            condition: `!isInServiceArea(zip, ['${zip.join("', '")}'])`,
            nextAction: "omit",
            fields: [
                {
                    name: "out_of_service_area",
                    type: "CARD",
                    variant: "h4",
                    text: "We are sorry, your address is outside of our service area.",
                    style: {
                        minHeight: "200px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                    },
                },
            ],
        });

        // add the header too.
        PREFERRED_TIME_HEADER.splice(2, 0, {
            step: "out_of_service_area",
            label: "Out of Service Area",
        });
    }

    // Build contact-only form fields
    const contactOnlyFields: FormField[] = [];

    // Add name field(s) - either full_name or first_name+last_name
    if (hasFirstAndLastName) {
        // Use first_name and last_name fields
        contactOnlyFields.push({ ...CONTACT_FIELDS[firstNameFieldIndex] });
        contactOnlyFields.push({ ...CONTACT_FIELDS[lastNameFieldIndex] });
    } else if (nameFieldIndex >= 0) {
        // Use full_name field
        contactOnlyFields.push({ ...CONTACT_FIELDS[nameFieldIndex] });
    }

    // Add both phone and email if they exist (they should have mandatoryGroup set)
    if (phoneFieldIndex >= 0) {
        contactOnlyFields.push({ ...CONTACT_FIELDS[phoneFieldIndex] });
    }
    if (emailFieldIndex >= 0) {
        contactOnlyFields.push({ ...CONTACT_FIELDS[emailFieldIndex] });
    }

    // Add company/organization fields if they exist
    const companyFieldIndex = CONTACT_FIELDS.findIndex((f) => f.name === "company");
    const orgFieldIndex = CONTACT_FIELDS.findIndex((f) => f.name === "organization");
    if (companyFieldIndex >= 0) {
        contactOnlyFields.push({ ...CONTACT_FIELDS[companyFieldIndex] });
    }
    if (orgFieldIndex >= 0) {
        contactOnlyFields.push({ ...CONTACT_FIELDS[orgFieldIndex] });
    }

    // message
    contactOnlyFields.push({
        name: "message",
        title: messageTitle || CONTACT_MESSAGE_TITLE,
        ...(props.messageDescription && { description: props.messageDescription }),
        label: props.messageDescription || "Let us know what we can help you with.",
        rows: 3,
        type: "TEXT",
        multiline: true,
        mandatory: requiredMessage,
        maxLength: messageMaxLength,
    });

    // Add disclaimer fields to contact-only form if provided
    if (props.disclaimer) {
        contactOnlyFields.push({
            name: "confirmation_card3_disclaimer",
            text: "DISCLAIMER",
            align: "left",
            type: "CARD",
            style: {
                marginTop: "15px",
                fontStyle: "normal",
                fontWeight: "bold",
            },
        });

        contactOnlyFields.push({
            name: "confirmation_card3_disclaimer_text",
            text: props.disclaimer.text,
            type: "CARD",
            style: {
                display: "flex",
                margin: "auto",
                width: "60%",
                fontWeight: "bold",
                fontSize: "0.8rem",
            },
        });

        // Add consent checkbox if required
        if (props.disclaimer.requireAccepted) {
            contactOnlyFields.push({
                name: "consent_approval",
                type: "CHECK",
                items: [
                    {
                        id: "agreed",
                        label: "I agree",
                    },
                ],
                mandatory: true,
                mandatoryError: 'Please click "I agree" to submit your request.',
            });
        }
    }

    const CONTACT_ONLY_STEPS: FormStep[] = [
        {
            crmSubmit: true,
            final: true,
            name: "contact_info",
            nextLabel: "Submit",
            nextAction: "submit",
            fields: contactOnlyFields,
            title: "Contact Information",
        },
        {
            fields: [
                {
                    name: "thank_you_text",
                    header: {
                        title: "Thank You",
                    },
                    text: "Somebody from our team will contact you as soon as possible to follow up with your request.",
                    type: "CARD",
                },
            ],
            previousAction: "omit",
            nextAction: "omit",
            name: "Thanks",
        },
    ];

    // Now build the fallback form

    const contactUsForm: MultistepForm = {
        name: "contact_us_only",
        type: "FORM",
        header: [
            {
                step: "contact_info",
                label: "Contact Info",
            },
            {
                step: "Thanks",
                label: "Thanks",
            },
        ],
        labelHeader: true,
        // "Step 1 of 3" and a progress bar take the place of the header's labels ("Contact
        // Info"). The header is still sent for older channels.
        progress: "steps",
        steps: [],
    };

    if (props.enablePreferredTime) {
        contactUsForm.name = "booking_preferred_time";
        contactUsForm.header = PREFERRED_TIME_HEADER;
        contactUsForm.steps = PREFERRED_TIME_STEPS;
        // The booking form's labels are its step headings, drawn beside the count.
        contactUsForm.progress = "labels";
    } else {
        contactUsForm.name = "contact_us_only";
        contactUsForm.steps = CONTACT_ONLY_STEPS;
    }

    // look at the headers and apply the overrides
    if (existsAndNotEmpty(props.headerOverrides)) {
        // loop through the header and find the step
        props.headerOverrides.forEach((header, index) => {
            if (contactUsForm.header[index] && !!header) {
                contactUsForm.header[index].label = header;
                // Labels the business wrote are kept beside the step count.
                contactUsForm.progress = "labels";
            }
        });
    }

    return contactUsForm;
}

/**
 * Gets the current form in use
 *
 * @param data
 * @param props
 * @returns
 */
function getFormBase(data: ContactCaptureData, props: FormResponseProps): MultistepForm {
    // check if scheduling is enabled, otherwise use the fallback form
    if (!data?.enableFormScheduling) {
        // remove this after a couple of releases
        log().warn(
            `NEW FEATURE! You must enable scheduling if you are running this standalone.  Set enableFormScheduling to true in handler data.`,
        );

        return getContactFormFallback(data, props);
    }

    const { formName } = props;
    const hasCustomForm = existsAndNotEmpty(data.forms);

    if (!hasCustomForm) {
        log().warn(`No custom forms found.  Using default form.`);
        return getContactFormFallback(
            {
                ...data,
                enablePreferredTime: true,
            },
            props,
        );
    }

    // forms can be empty
    let formDeclaration = (data?.forms || []).find((form) => {
        return form.name === formName;
    });

    if (!formDeclaration) {
        log().warn(`No form found with name: ${formName}.  Using first custom form.`);
        formDeclaration = data.forms[0];
    }

    // Going to augment the form with the service chip selected or default busy days
    formDeclaration.steps.forEach((step) => {
        if (existsAndNotEmpty(step.fields)) {
            if (props?.service) {
                // look for chip type
                const chipField: FormChipsInput = step.fields.find((field) => {
                    return field.type === "CHIPS";
                }) as FormChipsInput;

                if (chipField) {
                    // find the service chip
                    const serviceChip = chipField.items.find((item) => {
                        return item.id === props.service;
                    });

                    if (serviceChip) {
                        (serviceChip as SelectableItem).selected = true;
                    }
                }
            }

            // Also look for a DATE type field
            // and we set defaultBusyDays
            const dateField = step.fields.find((field) => {
                return isFormDateInput(field);
            });

            // see if they have any default busy days by checking keys on the
            const hasDefaultBusyDays = Object.keys(dateField?.defaultBusyDays || {}).length > 0;

            if (!!dateField && !hasDefaultBusyDays) {
                dateField.defaultBusyDays = data?.availabilitySettings?.defaultBusyDays;
            }
        }
    });

    return formDeclaration;
}

function getForm(data: ContactCaptureData, props: FormResponseProps): MultistepForm {
    // Adds the external booking handoff step when enabled; a no-op otherwise (so every
    // existing form stays byte-identical to today).
    return applyExternalBookingHandoff(getFormBase(data, props), data?.externalBooking);
}

export function getFormResponse(data: ContactCaptureData, props: FormResponseProps): Response {
    const form = getForm(data, props);

    // The form is a DISPLAY of type "FORM"
    const response: Response = {
        tag: "FORM",
        displays: [{ type: "FORM", ...form }],
    };

    return response;
}

/**
 * Gets the next step from the form
 *
 * @param data
 * @param formName
 * @param stepName
 * @returns
 */
export function getStepFromData(data: ContactCaptureData, props: FormResponseProps, stepName: string): FormStep {
    const formDeclaration = getForm(data, props);

    if (!formDeclaration) {
        throw new Error(`FormResponseStrategy: Unknown form: "${props.formName}"`);
    }

    const formStep = formDeclaration.steps.find((step) => {
        return step.name == stepName;
    });

    if (!formStep) {
        // this is getting thrown frequently  with undefined stepName and undefined formName
        throw new Error(`FormResponseStrategy: Unknown step: "${stepName}". Form: "${props.formName}"`);
    }

    return formStep;
}
