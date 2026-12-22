/*! Copyright (c) 2024, XAPP AI */
import * as chai from "chai";
import * as sinonChai from "sinon-chai";

import {
    FormCardInput,
    FormChipsInput,
    FormDateTimeInput,
    FormDropdownInput,
    FormField,
    FormFieldTextAddressInput,
    FormTextInput,
    MultistepForm,
    SelectableItem,
    TimeSlotSchedule,
} from "stentor-models";

import { isFormDateInput, isMultistepForm } from "../../../guards";
import {
    getFormResponse,
    getContactFormFallback,
    FormResponseProps,
    DEFAULT_MESSAGE_MAX_LENGTH,
    DEFAULT_PREFERRED_TIME_ITEMS,
} from "../forms";
import { ContactCaptureBlueprint, ContactCaptureData, ContactDataType, DataDescriptorBase } from "../../../data";

import {
    CUSTOM_FORM,
    SIMPLE_BLUEPRINT,
    BLUEPRINT_WITHOUT_FULL_NAME,
    BLUEPRINT_WITH_SERVICE_AREA_ZIP_CODES,
    CUSTOM_FORM_WITH_DATE,
} from "./assets";

chai.use(sinonChai);
const expect = chai.expect;

describe(`#${getFormResponse.name}()`, () => {
    describe("when passed empty props", () => {
        it("returns a contact form", () => {
            const response = getFormResponse(
                {
                    capture: SIMPLE_BLUEPRINT,
                },
                {},
            );

            expect(response).to.exist;

            const form =
                response && Array.isArray(response.displays) && response?.displays?.length > 0
                    ? response.displays[0]
                    : undefined;
            expect(form).to.exist;

            expect(isMultistepForm(form)).to.be.true;

            if (isMultistepForm(form)) {
                expect(form.name).to.equal("contact_us_only");
                expect(form.header).to.have.length(2);
                expect(form.steps).to.have.length(2);

                const step = form.steps[0];
                expect(step).to.exist;
                // name, phone, email, message
                expect(step.fields).to.have.length(4);
            }
        });
    });
    describe("when passed enabledPreferredTime", () => {
        it("returns a preferred time form", () => {
            const response = getFormResponse(
                {
                    enablePreferredTime: true,
                    capture: { data: [] },
                },
                {},
            );

            expect(response).to.exist;

            const form =
                response && Array.isArray(response.displays) && response?.displays?.length > 0
                    ? response.displays[0]
                    : undefined;
            expect(form).to.exist;

            expect(isMultistepForm(form)).to.be.true;

            if (isMultistepForm(form)) {
                //console.log(form);
                expect(form.name).to.equal("booking_preferred_time");
                expect(form.header).to.have.length(5);
                expect(form.steps).to.have.length(5);

                const step = form.steps[0];
                expect(step).to.exist;
                //console.log(step);
                // name, phone, message
                expect(step.fields).to.have.length(2);

                const chips = (step.fields[0] as FormChipsInput).items;
                expect(chips).to.have.length(3);
                // console.log(chips);
                const chip1 = chips[0];
                expect(chip1.id).to.equal("schedule_visit");
                expect(chip1.label).to.equal("Schedule Visit");

                const chip3 = chips[2];
                expect(chip3.id).to.equal("contact_us");
                expect(chip3.label).to.equal("Contact Us");

                // Get step 2, make sure we have the default fields
                const step2 = form.steps[1];
                expect(step2).to.exist;
                expect(step2.fields).to.have.length(4);
                // we need to have name, phone, email, zip
                const nameField = step2.fields[0];
                expect(nameField.name).to.equal("full_name");

                const phoneField = step2.fields[1];
                expect(phoneField.name).to.equal("phone");

                const emailField = step2.fields[2];
                expect(emailField.name).to.equal("email");

                const zipField = step2.fields[3];
                expect(zipField.name).to.equal("zip");
                if (zipField.type === "TEXT") {
                    expect((zipField as FormTextInput).format).to.equal("ZIP_CODE");
                }
            }
        });
        describe("when passes serviceOptions", () => {
            it("returns a preferred time form with the service options", () => {
                const response = getFormResponse(
                    {
                        enablePreferredTime: true,
                        capture: {
                            ...SIMPLE_BLUEPRINT,
                            serviceOptions: [
                                {
                                    id: "schedule_maintenance",
                                    label: "Schedule Maintenance",
                                },
                                {
                                    id: "emergency_service",
                                    label: "Emergency Service",
                                },
                            ],
                        },
                    },
                    {},
                );

                expect(response).to.exist;

                const form =
                    response && Array.isArray(response.displays) && response?.displays?.length > 0
                        ? response.displays[0]
                        : undefined;
                expect(form).to.exist;

                expect(isMultistepForm(form)).to.be.true;

                if (isMultistepForm(form)) {
                    //console.log(form);
                    expect(form.name).to.equal("booking_preferred_time");
                    expect(form.header).to.have.length(5);
                    expect(form.steps).to.have.length(5);

                    const step = form.steps[0];
                    expect(step).to.exist;
                    //console.log(step);
                    // name, phone, message
                    expect(step.fields).to.have.length(2);

                    const chips = (step.fields[0] as FormChipsInput).items;
                    expect(chips).to.have.length(2);

                    const chip1 = chips[0];
                    expect(chip1.id).to.equal("schedule_maintenance");
                    expect(chip1.label).to.equal("Schedule Maintenance");

                    const chip2 = chips[1];
                    expect(chip2.id).to.equal("emergency_service");
                    expect(chip2.label).to.equal("Emergency Service");

                    // Old behavior, we used to add a contact us chip if it wasn't there
                    //const chip3 = chips[2];
                    //expect(chip3.id).to.equal("contact_us");
                    //expect(chip3.label).to.equal("Contact Us");
                }
            });
        });
        describe("when passed blueprint data", () => {
            it("sets the appropriate fields", () => {
                const response = getFormResponse(
                    {
                        enablePreferredTime: true,
                        capture: SIMPLE_BLUEPRINT,
                    },
                    {},
                );

                expect(response).to.exist;
                const form =
                    response && Array.isArray(response.displays) && response?.displays?.length > 0
                        ? response.displays[0]
                        : undefined;
                expect(form).to.exist;

                expect(isMultistepForm(form)).to.be.true;

                if (isMultistepForm(form)) {
                    //console.log(form);
                    expect(form.name).to.equal("booking_preferred_time");
                    expect(form.header).to.have.length(5);
                    expect(form.steps).to.have.length(5);

                    const contactInfoStep = form.steps[1];
                    expect(contactInfoStep).to.exist;

                    expect(contactInfoStep.fields).to.have.length(3);

                    // first is name, second is email, third is phone
                    const nameField = contactInfoStep.fields[0];
                    expect(nameField.name).to.equal("full_name");
                    expect(nameField.mandatory).to.be.true;

                    const emailField = contactInfoStep.fields[1];
                    expect(emailField.name).to.equal("email");
                    expect(emailField.mandatory).to.be.false;

                    const phoneField = contactInfoStep.fields[2];
                    expect(phoneField.name).to.equal("phone");
                    expect(phoneField.mandatory).to.be.true;
                }
            });
        });
        describe("when passed serviceOptions & blueprint data", () => {
            it("sets the appropriate fields", () => {
                const response = getFormResponse(
                    {
                        enablePreferredTime: true,
                        capture: {
                            data: [
                                ...SIMPLE_BLUEPRINT.data,
                                {
                                    questionContentKey: "address",
                                    slotName: "address",
                                    type: "ADDRESS",
                                    required: true,
                                    active: true,
                                },
                            ],
                            addressAutocompleteParams: {
                                components: "country:us",
                            },
                            serviceOptions: [
                                {
                                    id: "free_quote",
                                    label: "Free Quote",
                                    requiresDate: false,
                                },
                                {
                                    id: "schedule_maintenance",
                                    label: "Schedule Maintenance",
                                    requiresDate: true,
                                },
                                {
                                    id: "emergency_service",
                                    label: "Emergency Service",
                                },
                                {
                                    id: "service_repair",
                                    label: "Service/Repair",
                                    requiresDate: true,
                                },
                            ],
                        },
                    },
                    {},
                );

                expect(response).to.exist;
                const form =
                    response && Array.isArray(response.displays) && response?.displays?.length > 0
                        ? response.displays[0]
                        : undefined;
                expect(form).to.exist;

                /// Helpful for copy pasting and testing
                //console.log(JSON.stringify(form, null, 2));

                expect(isMultistepForm(form)).to.be.true;

                if (isMultistepForm(form)) {
                    //console.log(form);
                    expect(form.name).to.equal("booking_preferred_time");
                    expect(form.header).to.have.length(5);
                    expect(form.steps).to.have.length(5);

                    // check services on first step
                    const step = form.steps[0];
                    expect(step).to.exist;

                    const chips = (step.fields[0] as FormChipsInput).items;
                    expect(chips).to.have.length(4);

                    const contactInfoStep = form.steps[1];
                    expect(contactInfoStep).to.exist;

                    expect(contactInfoStep.fields).to.have.length(4);

                    // first is name, second is email, third is phone
                    const nameField = contactInfoStep.fields[0];
                    expect(nameField.name).to.equal("full_name");
                    expect(nameField.mandatory).to.be.true;

                    const emailField = contactInfoStep.fields[1];
                    expect(emailField.name).to.equal("email");
                    expect(emailField.mandatory).to.be.false;

                    const phoneField = contactInfoStep.fields[2];
                    expect(phoneField.name).to.equal("phone");
                    expect(phoneField.mandatory).to.be.true;

                    const addressField: FormFieldTextAddressInput = contactInfoStep
                        .fields[3] as FormFieldTextAddressInput;
                    expect(addressField.name).to.equal("address");
                    expect(addressField.mandatory).to.be.true;
                    expect(addressField.mapsBaseUrl).to.equal("https://api.xapp.ai");
                    expect(addressField.mapsUrlQueryParams).to.deep.equal({ components: "country:us" });

                    // check the preferredTime step and check the conditional
                    const preferredTimeStep = form.steps[2];
                    expect(preferredTimeStep).to.exist;
                    expect(preferredTimeStep.name).to.equal("preferred_time");
                    const condition = preferredTimeStep.condition;
                    expect(condition).to.equal(
                        "help_type.includes('schedule_maintenance') || help_type.includes('service_repair')",
                    );
                }
            });
        });
        describe("when address field has mapsUrlQueryParams at field level", () => {
            it("uses field-level mapsUrlQueryParams instead of capture-level", () => {
                const captureData: ContactCaptureBlueprint = {
                    ...SIMPLE_BLUEPRINT,
                    data: [
                        ...SIMPLE_BLUEPRINT.data.filter((d) => d.slotName !== "address"),
                        {
                            questionContentKey: "address",
                            slotName: "address",
                            type: "ADDRESS" as const,
                            required: true,
                            active: true,
                            mapsUrlQueryParams: {
                                components: "country:au",
                            },
                        },
                    ],
                    // This should be overridden by field-level setting
                    addressAutocompleteParams: {
                        components: "country:us",
                    },
                };

                const response = getFormResponse(
                    {
                        enablePreferredTime: true,
                        capture: captureData,
                    },
                    {},
                );

                expect(response).to.exist;
                const form =
                    response && Array.isArray(response.displays) && response?.displays?.length > 0
                        ? response.displays[0]
                        : undefined;
                expect(form).to.exist;

                expect(isMultistepForm(form)).to.be.true;

                if (isMultistepForm(form)) {
                    const contactInfoStep = form.steps[1];
                    expect(contactInfoStep).to.exist;

                    const addressField: FormFieldTextAddressInput = contactInfoStep.fields.find(
                        (field) => field.name === "address",
                    ) as FormFieldTextAddressInput;
                    expect(addressField).to.exist;
                    expect(addressField.name).to.equal("address");
                    expect(addressField.mandatory).to.be.true;
                    // Should use field-level params (country:au), not capture-level (country:us)
                    expect(addressField.mapsUrlQueryParams).to.deep.equal({ components: "country:au" });
                }
            });

            it("uses field-level mapsUrlQueryParams when no capture-level setting exists", () => {
                const captureData: ContactCaptureBlueprint = {
                    ...SIMPLE_BLUEPRINT,
                    data: [
                        ...SIMPLE_BLUEPRINT.data.filter((d) => d.slotName !== "address"),
                        {
                            questionContentKey: "address",
                            slotName: "address",
                            type: "ADDRESS" as const,
                            required: true,
                            active: true,
                            mapsUrlQueryParams: {
                                components: "country:ca",
                            },
                        },
                    ],
                    // No addressAutocompleteParams at capture level
                };

                const response = getFormResponse(
                    {
                        enablePreferredTime: true,
                        capture: captureData,
                    },
                    {},
                );

                expect(response).to.exist;
                const form =
                    response && Array.isArray(response.displays) && response?.displays?.length > 0
                        ? response.displays[0]
                        : undefined;
                expect(form).to.exist;

                expect(isMultistepForm(form)).to.be.true;

                if (isMultistepForm(form)) {
                    const contactInfoStep = form.steps[1];
                    expect(contactInfoStep).to.exist;

                    const addressField: FormFieldTextAddressInput = contactInfoStep.fields.find(
                        (field) => field.name === "address",
                    ) as FormFieldTextAddressInput;
                    expect(addressField).to.exist;
                    expect(addressField.mapsUrlQueryParams).to.deep.equal({ components: "country:ca" });
                }
            });

            it("falls back to capture-level when field-level mapsUrlQueryParams is not set", () => {
                const captureData: ContactCaptureBlueprint = {
                    ...SIMPLE_BLUEPRINT,
                    data: [
                        ...SIMPLE_BLUEPRINT.data.filter((d) => d.slotName !== "address"),
                        {
                            questionContentKey: "address",
                            slotName: "address",
                            type: "ADDRESS" as const,
                            required: true,
                            active: true,
                            // No mapsUrlQueryParams at field level
                        },
                    ],
                    addressAutocompleteParams: {
                        components: "country:gb",
                    },
                };

                const response = getFormResponse(
                    {
                        enablePreferredTime: true,
                        capture: captureData,
                    },
                    {},
                );

                expect(response).to.exist;
                const form =
                    response && Array.isArray(response.displays) && response?.displays?.length > 0
                        ? response.displays[0]
                        : undefined;
                expect(form).to.exist;

                expect(isMultistepForm(form)).to.be.true;

                if (isMultistepForm(form)) {
                    const contactInfoStep = form.steps[1];
                    expect(contactInfoStep).to.exist;

                    const addressField: FormFieldTextAddressInput = contactInfoStep.fields.find(
                        (field) => field.name === "address",
                    ) as FormFieldTextAddressInput;
                    expect(addressField).to.exist;
                    // Should use capture-level params (country:gb)
                    expect(addressField.mapsUrlQueryParams).to.deep.equal({ components: "country:gb" });
                }
            });
        });
        describe("when address field sets requireSelection", () => {
            const addressFieldFor = (requireSelection?: boolean): FormFieldTextAddressInput | undefined => {
                const captureData: ContactCaptureBlueprint = {
                    ...SIMPLE_BLUEPRINT,
                    data: [
                        ...SIMPLE_BLUEPRINT.data.filter((d) => d.slotName !== "address"),
                        {
                            questionContentKey: "address",
                            slotName: "address",
                            type: "ADDRESS" as const,
                            active: true,
                            ...(requireSelection === undefined ? {} : { requireSelection }),
                        },
                    ],
                };
                const response = getFormResponse({ enablePreferredTime: true, capture: captureData }, {});
                const form = response?.displays?.[0];
                if (!isMultistepForm(form)) {
                    return undefined;
                }
                for (const step of form.steps) {
                    const found = step.fields.find((f) => f.name === "address");
                    if (found) {
                        return found as FormFieldTextAddressInput;
                    }
                }
                return undefined;
            };

            it("passes requireSelection true to the form field", () => {
                const addressField = addressFieldFor(true);
                expect(addressField).to.exist;
                expect(addressField?.requireSelection).to.be.true;
            });

            it("passes requireSelection false to the form field", () => {
                const addressField = addressFieldFor(false);
                expect(addressField).to.exist;
                expect(addressField?.requireSelection).to.be.false;
            });

            it("leaves requireSelection unset when the data field does not set it", () => {
                const addressField = addressFieldFor(undefined);
                expect(addressField).to.exist;
                expect(addressField).to.not.have.property("requireSelection");
            });
        });
    });
    describe("when passed enableFormScheduling", () => {
        it("returns a fallback form when no custom form is provided", () => {
            const response = getFormResponse(
                {
                    enableFormScheduling: true,
                    capture: {
                        ...SIMPLE_BLUEPRINT,
                        serviceOptions: [
                            {
                                id: "schedule_maintenance",
                                label: "Schedule Maintenance",
                            },
                            {
                                id: "emergency_service",
                                label: "Emergency Service",
                            },
                        ],
                    },
                },
                {},
            );

            expect(response).to.exist;

            const form =
                response && Array.isArray(response.displays) && response?.displays?.length > 0
                    ? response.displays[0]
                    : undefined;
            expect(form).to.exist;

            expect(isMultistepForm(form)).to.be.true;

            if (isMultistepForm(form)) {
                //console.log(form);
                expect(form.name).to.equal("booking_preferred_time");
                expect(form.header).to.have.length(5);
                expect(form.steps).to.have.length(5);

                const step = form.steps[0];
                expect(step).to.exist;
                //console.log(step);
                // name, phone, message
                expect(step.fields).to.have.length(2);

                const chips = (step.fields[0] as FormChipsInput).items;
                expect(chips).to.have.length(2);
                //console.log(chips);
                const chip1 = chips[0];
                expect(chip1.id).to.equal("schedule_maintenance");
                expect(chip1.label).to.equal("Schedule Maintenance");

                const chip2 = chips[1];
                expect(chip2.id).to.equal("emergency_service");
                expect(chip2.label).to.equal("Emergency Service");

                // old behavior, we used to add a contact us chip if it wasn't there
                // const chip3 = chips[2];
                // expect(chip3.id).to.equal("contact_us");
                // expect(chip3.label).to.equal("Contact Us");
            }
        });
        it("returns a custom form", () => {
            const response = getFormResponse(
                {
                    enableFormScheduling: true,
                    capture: {
                        ...SIMPLE_BLUEPRINT,
                        serviceOptions: [
                            {
                                id: "schedule_maintenance",
                                label: "Schedule Maintenance",
                            },
                            {
                                id: "emergency_service",
                                label: "Emergency Service",
                            },
                        ],
                    },
                    forms: [CUSTOM_FORM],
                },
                {},
            );

            expect(response).to.exist;

            const form =
                response && Array.isArray(response.displays) && response?.displays?.length > 0
                    ? response.displays[0]
                    : undefined;
            expect(form).to.exist;

            expect(isMultistepForm(form)).to.be.true;

            if (isMultistepForm(form)) {
                //console.log(form);
                expect(form.name).to.equal("main");
                expect(form.header).to.have.length(2);
                expect(form.steps).to.have.length(2);

                const step = form.steps[0];
                expect(step).to.exist;
                //console.log(step);
                // name, phone, message
                expect(step.fields).to.have.length(4);
            }
        });
    });
    describe("with a custom form and default busy days", () => {
        it("returns the custom form with default busy days", () => {
            const response = getFormResponse(
                {
                    capture: SIMPLE_BLUEPRINT,
                    forms: [CUSTOM_FORM_WITH_DATE],
                    enableFormScheduling: true,
                    availabilitySettings: {
                        defaultBusyDays: {
                            availableDays: ["monday", "tuesday", "wednesday"],
                        },
                    },
                },
                {},
            );

            expect(response).to.exist;

            const form =
                response && Array.isArray(response.displays) && response?.displays?.length > 0
                    ? response.displays[0]
                    : undefined;

            expect(form).to.exist;
            expect(isMultistepForm(form)).to.be.true;

            if (isMultistepForm(form)) {
                expect(form.steps).to.have.length(3);

                // 2nd step is calendar
                const calendarStep = form.steps[1];
                expect(calendarStep).to.exist;
                expect(calendarStep.fields).to.have.length(1);
                const calendarField = calendarStep.fields[0];

                expect(calendarField.type).to.equal("DATE");
                expect(isFormDateInput(calendarField)).to.be.true;
                if (isFormDateInput(calendarField)) {
                    expect(calendarField.name).to.equal("date");
                    expect(calendarField.mandatory).to.be.true;
                    expect(calendarField.defaultBusyDays).to.exist;
                    expect(calendarField.defaultBusyDays).to.deep.equal({
                        availableDays: ["monday", "tuesday", "wednesday"],
                    });
                }
            }
        });
    });
    // Reproduces the maga-plumbing handler payload where `capture` is entirely
    // absent. The form widget should still render the default fallback form
    // instead of throwing a TypeError reading properties of undefined.
    describe("when handler data has no capture property", () => {
        const HANDLER_DATA_WITHOUT_CAPTURE = {
            inputUnknownStrategy: "REPROMPT" as const,
            chat: { followUp: " " },
            // intentionally no capture, no captureLead, no forms,
            // no CAPTURE_MAIN_FORM, no enableFormScheduling
        } as unknown as ContactCaptureData;

        it("does not throw when generating the contact-only form", () => {
            expect(() => getFormResponse(HANDLER_DATA_WITHOUT_CAPTURE, {})).to.not.throw();
        });

        it("returns the contact_us_only fallback form with default fields", () => {
            const response = getFormResponse(HANDLER_DATA_WITHOUT_CAPTURE, {});

            const form =
                response && Array.isArray(response.displays) && response?.displays?.length > 0
                    ? response.displays[0]
                    : undefined;
            expect(form).to.exist;
            expect(isMultistepForm(form)).to.be.true;
            if (isMultistepForm(form)) {
                expect(form.name).to.equal("contact_us_only");
                expect(form.steps).to.have.length(2);
                // default name, phone, email, zip, message → 5 fields on the
                // single step contact-only form (zip is in DEFAULT_CONTACT_FIELDS)
                const step = form.steps[0];
                const fieldNames = step.fields.map((f) => f.name);
                expect(fieldNames).to.include("full_name");
                expect(fieldNames).to.include("phone");
                expect(fieldNames).to.include("email");
                expect(fieldNames).to.include("message");
            }
        });

        it("does not throw with enablePreferredTime when capture is missing", () => {
            expect(() => getFormResponse(HANDLER_DATA_WITHOUT_CAPTURE, { enablePreferredTime: true })).to.not.throw();
        });
    });
});

describe(`#${getContactFormFallback.name}()`, () => {
    describe("when passed empty props", () => {
        it("returns as expected", () => {
            const form = getContactFormFallback({ capture: SIMPLE_BLUEPRINT }, {});
            expect(form).to.exist;

            expect(form.steps).to.have.length(2);

            const step = form.steps[0];
            expect(step).to.exist;
            // name, phone, email, message
            expect(step.fields).to.have.length(4);
        });
    });
    describe("when passed fallback props", () => {
        it("returns as expected", () => {
            const form = getContactFormFallback(
                { capture: SIMPLE_BLUEPRINT },
                { enablePreferredTime: true, service: "schedule_maintenance" },
            );

            expect(form).to.exist;
            expect(form.steps).to.have.length(5);

            const step = form.steps[0];
            expect(step).to.exist;
            // service field and message field
            expect(step.fields).to.have.length(2);

            // items, should be 3
            const chipItem = step.fields[0];
            expect(chipItem.type).to.equal("CHIPS");
            if (chipItem.type === "CHIPS") {
                const items = (chipItem as FormChipsInput).items;
                expect(items).to.have.length(4);
                const schedule = items[0];
                expect((schedule as SelectableItem).selected).to.be.true;
                expect(schedule.id).to.equal("schedule_maintenance");
                expect(schedule.label).to.equal("Schedule Maintenance");
            }
        });
        describe("with an existing service", () => {
            it("returns as expected", () => {
                const form = getContactFormFallback(
                    { capture: SIMPLE_BLUEPRINT },
                    { enablePreferredTime: true, service: "contact_us" },
                );

                expect(form).to.exist;
                expect(form.steps).to.have.length(5);

                // console.log(JSON.stringify(form.steps, null, 2));

                const step = form.steps[0];
                expect(step).to.exist;
                // service field and message field
                expect(step.fields).to.have.length(2);

                const chipItem = step.fields[0];
                expect(chipItem.type).to.equal("CHIPS");
                if (chipItem.type === "CHIPS") {
                    const items = (chipItem as FormChipsInput).items;
                    expect(items).to.have.length(3);
                    const schedule = items[2];
                    expect((schedule as SelectableItem).selected).to.be.true;
                    expect(schedule.id).to.equal("contact_us");
                    expect(schedule.label).to.equal("Contact Us");
                }
            });
        });
        describe("with header overrides", () => {
            it("returns as expected", () => {
                const form = getContactFormFallback(
                    { capture: SIMPLE_BLUEPRINT },
                    {
                        enablePreferredTime: true,
                        service: "schedule_maintenance",
                        headerOverrides: ["How can I help?", "", "Meeting Preference"],
                    },
                );

                expect(form).to.exist;
                expect(form.steps).to.have.length(5);

                expect(form.header).to.have.length(5);
                expect(form.header[0].label).to.equal("How can I help?");
                // we use the existing
                expect(form.header[1].label).to.equal("Contact information");
                expect(form.header[2].label).to.equal("Meeting Preference");
            });
        });
    });
    describe("the refreshed default form", () => {
        const messageOf = (form: MultistepForm, stepName: string): FormTextInput =>
            form.steps.find((step) => step.name === stepName).fields.find((field) => field.name === "message");

        it("asks for the message with a heading and an example, and keeps the label for older widgets", () => {
            const form = getContactFormFallback({ capture: SIMPLE_BLUEPRINT }, { enablePreferredTime: true });
            const message = messageOf(form, "service_request");

            expect(message.title).to.equal("What's going on?");
            expect(message.placeholder).to.equal("e.g. What's happening, where in the house, and when it started.");
            // Why it matters is written by the widget, which knows the business's name.
            expect(message.description).to.equal(undefined);
            expect(message.label).to.equal("Please provide us with more details about your request");
        });

        it("uses the business's own message description as the description", () => {
            const form = getContactFormFallback(
                { capture: SIMPLE_BLUEPRINT },
                { enablePreferredTime: true, messageDescription: "Tell us the make and model." },
            );
            const message = messageOf(form, "service_request");

            expect(message.title).to.equal("What's going on?");
            expect(message.description).to.equal("Tell us the make and model.");
            expect(message.label).to.equal("Tell us the make and model.");
        });

        it("asks the contact-only form's message the same way", () => {
            const form = getContactFormFallback({ capture: SIMPLE_BLUEPRINT }, {});
            const message = messageOf(form, "contact_info");

            expect(message.title).to.equal("How can we help?");
            expect(message.description).to.equal(undefined);
            expect(message.label).to.equal("Let us know what we can help you with.");

            const described = getContactFormFallback(
                { capture: SIMPLE_BLUEPRINT },
                { messageDescription: "Tell us the make and model." },
            );
            expect(messageOf(described, "contact_info").description).to.equal("Tell us the make and model.");
        });

        it("names each booking step in the header, beside the step count", () => {
            const booking = getContactFormFallback({ capture: SIMPLE_BLUEPRINT }, { enablePreferredTime: true });
            const contact = getContactFormFallback({ capture: SIMPLE_BLUEPRINT }, {});

            expect(booking.progress).to.equal("labels");
            expect(booking.labelHeader).to.equal(true);
            expect(booking.header.map((item) => item.label)).to.deep.equal([
                "What can we help you with?",
                "Contact information",
                "Preferred date",
                "Review",
                "Request Submitted",
            ]);
            // The contact-only form keeps the count alone.
            expect(contact.progress).to.equal("steps");
        });

        it("names the first step with the business's own service question", () => {
            const form = getContactFormFallback(
                { capture: SIMPLE_BLUEPRINT },
                { enablePreferredTime: true, serviceSelectionTitle: "Which system needs work?" },
            );

            expect(form.header[0].label).to.equal("Which system needs work?");
        });

        it("draws no step heading of its own under a header that already names the step", () => {
            const form = getContactFormFallback({ capture: SIMPLE_BLUEPRINT }, { enablePreferredTime: true });
            const contactInfo = form.steps.find((step) => step.name === "contact_info");
            const chips = form.steps[0].fields.find((field) => field.name === "help_type") as FormChipsInput;

            expect(contactInfo.title).to.equal(undefined);
            // The chips keep their title: it names the group for a screen reader, and the widget
            // hides it when the header says the same.
            expect(chips.title).to.equal("What can we help you with?");
        });

        it("asks the visitor to review the request from the date step", () => {
            const form = getContactFormFallback({ capture: SIMPLE_BLUEPRINT }, { enablePreferredTime: true });

            expect(form.steps.find((step) => step.name === "preferred_time").nextLabel).to.equal("Review request");
        });

        it("sets the review out on the left", () => {
            const form = getContactFormFallback(
                { capture: SIMPLE_BLUEPRINT },
                { enablePreferredTime: true, disclaimer: { text: "We may text you.", requireAccepted: false } },
            );
            const cards = form.steps
                .find((step) => step.name === "confirmation")
                .fields.filter((field) => field.type === "CARD") as FormCardInput[];

            expect(cards.length).to.be.greaterThan(5);
            cards.forEach((card) => {
                expect(card.align, card.name).to.equal("left");
                // A centred column at 60% width cannot line up with the rest of the left edge.
                expect((card.style as Record<string, unknown>)?.width, card.name).to.equal(undefined);
                expect((card.style as Record<string, unknown>)?.margin, card.name).to.equal(undefined);
            });
        });

        it("keeps the header labels a business wrote", () => {
            const form = getContactFormFallback(
                { capture: SIMPLE_BLUEPRINT },
                { enablePreferredTime: true, headerOverrides: ["How can I help?", "", "Meeting Preference"] },
            );

            expect(form.progress).to.equal("labels");
            expect(form.header[0].label).to.equal("How can I help?");
        });

        it("does not treat empty header overrides as the business's labels", () => {
            const form = getContactFormFallback({ capture: SIMPLE_BLUEPRINT }, { headerOverrides: ["", ""] });

            expect(form.progress).to.equal("steps");
        });
    });
    describe("when using first_name and last_name instead of full_name", () => {
        it("uses first_name and last_name fields in preferred time form", () => {
            const form = getContactFormFallback(
                { capture: BLUEPRINT_WITHOUT_FULL_NAME },
                { enablePreferredTime: true, service: "schedule_maintenance" },
            );

            expect(form).to.exist;
            expect(form.steps).to.have.length(5);

            const step = form.steps[1];
            expect(step).to.exist;

            // first_name, last_name & phone
            expect(step.fields).to.have.length(3);

            const firstName = step.fields[0];
            expect(firstName.name).to.equal("first_name");

            const lastName = step.fields[1];
            expect(lastName.name).to.equal("last_name");

            const phone = step.fields[2];
            expect(phone.name).to.equal("phone");
        });

        it("uses first_name and last_name fields in contact-only form", () => {
            const form = getContactFormFallback(
                { capture: BLUEPRINT_WITHOUT_FULL_NAME },
                { enablePreferredTime: false },
            );

            expect(form).to.exist;
            expect(form.name).to.equal("contact_us_only");

            const step = form.steps[0];
            expect(step).to.exist;

            // first_name, last_name, phone & message
            expect(step.fields).to.have.length(4);

            expect(step.fields[0].name).to.equal("first_name");
            expect(step.fields[1].name).to.equal("last_name");
            expect(step.fields[2].name).to.equal("phone");
            expect(step.fields[3].name).to.equal("message");
        });

        it("sets correct field properties on first_name and last_name", () => {
            const form = getContactFormFallback(
                { capture: BLUEPRINT_WITHOUT_FULL_NAME },
                { enablePreferredTime: true },
            );

            const step = form.steps[1];
            const firstName = step.fields[0];
            const lastName = step.fields[1];

            // Check first_name properties
            expect(firstName.name).to.equal("first_name");
            expect((firstName as any).label).to.equal("First Name");
            expect((firstName as any).placeholder).to.equal("Your first name");
            expect((firstName as any).maxLength).to.equal(50);
            expect(firstName.mandatory).to.be.true;

            // Check last_name properties
            expect(lastName.name).to.equal("last_name");
            expect((lastName as any).label).to.equal("Last Name");
            expect((lastName as any).placeholder).to.equal("Your last name");
            expect((lastName as any).maxLength).to.equal(50);
            expect(lastName.mandatory).to.be.true;
        });

        it("includes first/last name confirmation card in confirmation step", () => {
            const form = getContactFormFallback(
                { capture: BLUEPRINT_WITHOUT_FULL_NAME },
                { enablePreferredTime: true },
            );

            // Find confirmation step
            const confirmationStep = form.steps.find((s) => s.name === "confirmation");
            expect(confirmationStep).to.exist;

            // Find the split name confirmation card
            const nameCard = confirmationStep!.fields.find((f) => f.name === "confirmation_card_name_split");
            expect(nameCard).to.exist;
            expect((nameCard as any).text).to.equal("#{first_name} #{last_name}");
            // Uses AND logic to only display when BOTH fields have values (avoids partial name display)
            expect((nameCard as any).condition).to.equal("!!first_name && !!last_name");
        });

        it("confirmation card conditions prevent partial name display", () => {
            const form = getContactFormFallback(
                { capture: BLUEPRINT_WITHOUT_FULL_NAME },
                { enablePreferredTime: true },
            );

            const confirmationStep = form.steps.find((s) => s.name === "confirmation");
            expect(confirmationStep).to.exist;

            // Find both name cards
            const fullNameCard = confirmationStep!.fields.find((f) => f.name === "confirmation_card_name");
            const splitNameCard = confirmationStep!.fields.find((f) => f.name === "confirmation_card_name_split");

            expect(fullNameCard).to.exist;
            expect(splitNameCard).to.exist;

            // full_name card only shows when full_name exists AND first/last don't
            expect((fullNameCard as any).condition).to.equal("!!full_name && !first_name && !last_name");

            // split name card only shows when BOTH first AND last exist (prevents "John " or " Smith")
            expect((splitNameCard as any).condition).to.equal("!!first_name && !!last_name");
        });

        it("falls back to full_name when only first_name is provided (no last_name)", () => {
            const form = getContactFormFallback(
                {
                    capture: {
                        data: [
                            {
                                slotName: "first_name",
                                active: true,
                                type: "FIRST_NAME",
                                questionContentKey: "FirstNameQuestionContent",
                            },
                            {
                                slotName: "phone",
                                active: true,
                                type: "PHONE",
                                questionContentKey: "PhoneQuestionContent",
                            },
                        ],
                    },
                },
                { enablePreferredTime: true },
            );

            const step = form.steps[1];

            // Should have full_name (fallback), first_name, and phone
            // Because we need BOTH first_name AND last_name to skip full_name fallback
            const fieldNames = step.fields.map((f) => f.name);
            expect(fieldNames).to.include("full_name");
            expect(fieldNames).to.include("first_name");
            expect(fieldNames).to.include("phone");
        });

        it("falls back to full_name when only last_name is provided (no first_name)", () => {
            const form = getContactFormFallback(
                {
                    capture: {
                        data: [
                            {
                                slotName: "last_name",
                                active: true,
                                type: "LAST_NAME",
                                questionContentKey: "LastNameQuestionContent",
                            },
                            {
                                slotName: "phone",
                                active: true,
                                type: "PHONE",
                                questionContentKey: "PhoneQuestionContent",
                            },
                        ],
                    },
                },
                { enablePreferredTime: true },
            );

            const step = form.steps[1];

            // Should have full_name (fallback), last_name, and phone
            const fieldNames = step.fields.map((f) => f.name);
            expect(fieldNames).to.include("full_name");
            expect(fieldNames).to.include("last_name");
            expect(fieldNames).to.include("phone");
        });

        it("respects required: false on first_name field", () => {
            const form = getContactFormFallback(
                {
                    capture: {
                        data: [
                            {
                                slotName: "first_name",
                                active: true,
                                type: "FIRST_NAME",
                                questionContentKey: "FirstNameQuestionContent",
                                required: false,
                            },
                            {
                                slotName: "last_name",
                                active: true,
                                type: "LAST_NAME",
                                questionContentKey: "LastNameQuestionContent",
                                required: true,
                            },
                            {
                                slotName: "phone",
                                active: true,
                                type: "PHONE",
                                questionContentKey: "PhoneQuestionContent",
                            },
                        ],
                    },
                },
                { enablePreferredTime: true },
            );

            const step = form.steps[1];
            const firstName = step.fields.find((f) => f.name === "first_name");
            const lastName = step.fields.find((f) => f.name === "last_name");

            expect(firstName!.mandatory).to.be.false;
            expect(lastName!.mandatory).to.be.true;
        });

        it("enforces at least one name field is mandatory when all have required: false", () => {
            const form = getContactFormFallback(
                {
                    capture: {
                        data: [
                            {
                                slotName: "first_name",
                                active: true,
                                type: "FIRST_NAME",
                                questionContentKey: "FirstNameQuestionContent",
                                required: false,
                            },
                            {
                                slotName: "last_name",
                                active: true,
                                type: "LAST_NAME",
                                questionContentKey: "LastNameQuestionContent",
                                required: false,
                            },
                            {
                                slotName: "phone",
                                active: true,
                                type: "PHONE",
                                questionContentKey: "PhoneQuestionContent",
                            },
                        ],
                    },
                },
                { enablePreferredTime: true },
            );

            const step = form.steps[1];
            const firstName = step.fields.find((f) => f.name === "first_name");
            const lastName = step.fields.find((f) => f.name === "last_name");

            // First name field should be enforced as mandatory since it's the first name field
            expect(firstName!.mandatory).to.be.true;
            // Last name can remain optional since first_name is now mandatory
            expect(lastName!.mandatory).to.be.false;
        });

        it("enforces full_name as mandatory when it has required: false and is the only name field", () => {
            const form = getContactFormFallback(
                {
                    capture: {
                        data: [
                            {
                                slotName: "full_name",
                                active: true,
                                type: "FULL_NAME",
                                questionContentKey: "FullNameQuestionContent",
                                required: false,
                            },
                            {
                                slotName: "phone",
                                active: true,
                                type: "PHONE",
                                questionContentKey: "PhoneQuestionContent",
                            },
                        ],
                    },
                },
                { enablePreferredTime: true },
            );

            const step = form.steps[1];
            const fullName = step.fields.find((f) => f.name === "full_name");

            // full_name should be enforced as mandatory even though required: false
            expect(fullName!.mandatory).to.be.true;
        });

        it("allows full_name to be optional when first_name is mandatory", () => {
            const form = getContactFormFallback(
                {
                    capture: {
                        data: [
                            {
                                slotName: "full_name",
                                active: true,
                                type: "FULL_NAME",
                                questionContentKey: "FullNameQuestionContent",
                                required: false,
                            },
                            {
                                slotName: "first_name",
                                active: true,
                                type: "FIRST_NAME",
                                questionContentKey: "FirstNameQuestionContent",
                                required: true,
                            },
                            {
                                slotName: "phone",
                                active: true,
                                type: "PHONE",
                                questionContentKey: "PhoneQuestionContent",
                            },
                        ],
                    },
                },
                { enablePreferredTime: true },
            );

            const step = form.steps[1];
            const fullName = step.fields.find((f) => f.name === "full_name");
            const firstName = step.fields.find((f) => f.name === "first_name");

            // full_name can be optional since first_name is mandatory
            expect(fullName!.mandatory).to.be.false;
            expect(firstName!.mandatory).to.be.true;
        });

        it("prioritizes first_name when enforcing mandatory on all optional name fields", () => {
            const form = getContactFormFallback(
                {
                    capture: {
                        data: [
                            {
                                slotName: "full_name",
                                active: true,
                                type: "FULL_NAME",
                                questionContentKey: "FullNameQuestionContent",
                                required: false,
                            },
                            {
                                slotName: "first_name",
                                active: true,
                                type: "FIRST_NAME",
                                questionContentKey: "FirstNameQuestionContent",
                                required: false,
                            },
                            {
                                slotName: "last_name",
                                active: true,
                                type: "LAST_NAME",
                                questionContentKey: "LastNameQuestionContent",
                                required: false,
                            },
                            {
                                slotName: "phone",
                                active: true,
                                type: "PHONE",
                                questionContentKey: "PhoneQuestionContent",
                            },
                        ],
                    },
                },
                { enablePreferredTime: true },
            );

            const step = form.steps[1];
            const fullName = step.fields.find((f) => f.name === "full_name");
            const firstName = step.fields.find((f) => f.name === "first_name");
            const lastName = step.fields.find((f) => f.name === "last_name");

            // first_name gets priority when enforcing mandatory (first_name > full_name > last_name)
            expect(firstName!.mandatory).to.be.true;
            expect(fullName!.mandatory).to.be.false;
            expect(lastName!.mandatory).to.be.false;
        });

        it("shows split name confirmation card when all three name fields are present", () => {
            const form = getContactFormFallback(
                {
                    capture: {
                        data: [
                            {
                                slotName: "full_name",
                                active: true,
                                type: "FULL_NAME",
                                questionContentKey: "FullNameQuestionContent",
                            },
                            {
                                slotName: "first_name",
                                active: true,
                                type: "FIRST_NAME",
                                questionContentKey: "FirstNameQuestionContent",
                            },
                            {
                                slotName: "last_name",
                                active: true,
                                type: "LAST_NAME",
                                questionContentKey: "LastNameQuestionContent",
                            },
                            {
                                slotName: "phone",
                                active: true,
                                type: "PHONE",
                                questionContentKey: "PhoneQuestionContent",
                            },
                        ],
                    },
                },
                { enablePreferredTime: true },
            );

            const confirmationStep = form.steps.find((s) => s.name === "confirmation");
            expect(confirmationStep).to.exist;

            const fullNameCard = confirmationStep!.fields.find((f) => f.name === "confirmation_card_name");
            const splitNameCard = confirmationStep!.fields.find((f) => f.name === "confirmation_card_name_split");

            // When all three fields exist, split name card shows (first_name && last_name condition)
            // full_name card doesn't show (requires !first_name && !last_name)
            expect((fullNameCard as any).condition).to.equal("!!full_name && !first_name && !last_name");
            expect((splitNameCard as any).condition).to.equal("!!first_name && !!last_name");
            // This means when all three are present, the split name card displays
        });

        it("uses first/last name for FORM channel while full_name is for CHAT channel", () => {
            const form = getContactFormFallback(
                {
                    capture: {
                        data: [
                            {
                                slotName: "first_name",
                                active: true,
                                type: "FIRST_NAME",
                                questionContentKey: "FirstNameQuestionContent",
                                channel: "FORM",
                                required: true,
                            },
                            {
                                slotName: "last_name",
                                active: true,
                                type: "LAST_NAME",
                                questionContentKey: "LastNameQuestionContent",
                                channel: "FORM",
                                required: true,
                            },
                            {
                                slotName: "full_name",
                                active: true,
                                type: "FULL_NAME",
                                questionContentKey: "FullNameQuestionContent",
                                channel: "CHAT",
                            },
                            {
                                slotName: "phone",
                                active: true,
                                type: "PHONE",
                                questionContentKey: "PhoneQuestionContent",
                            },
                            {
                                slotName: "email",
                                active: true,
                                type: "EMAIL",
                                questionContentKey: "EmailQuestionContent",
                            },
                        ],
                    },
                },
                { enablePreferredTime: true },
            );

            const step = form.steps[1];
            const fieldNames = step.fields.map((f) => f.name);

            // Should have first_name and last_name but NOT full_name (since full_name is CHAT only)
            expect(fieldNames).to.include("first_name");
            expect(fieldNames).to.include("last_name");
            expect(fieldNames).to.not.include("full_name");
            expect(fieldNames).to.include("phone");
            expect(fieldNames).to.include("email");

            // Verify order: first_name, last_name, phone, email
            expect(step.fields[0].name).to.equal("first_name");
            expect(step.fields[1].name).to.equal("last_name");
        });

        it("uses first/last name for FORM channel in contact-only form", () => {
            const form = getContactFormFallback(
                {
                    capture: {
                        data: [
                            {
                                slotName: "first_name",
                                active: true,
                                type: "FIRST_NAME",
                                questionContentKey: "FirstNameQuestionContent",
                                channel: "FORM",
                                required: true,
                            },
                            {
                                slotName: "last_name",
                                active: true,
                                type: "LAST_NAME",
                                questionContentKey: "LastNameQuestionContent",
                                channel: "FORM",
                                required: true,
                            },
                            {
                                slotName: "full_name",
                                active: true,
                                type: "FULL_NAME",
                                questionContentKey: "FullNameQuestionContent",
                                channel: "CHAT",
                            },
                            {
                                slotName: "phone",
                                active: true,
                                type: "PHONE",
                                questionContentKey: "PhoneQuestionContent",
                            },
                        ],
                    },
                },
                { enablePreferredTime: false },
            );

            const step = form.steps[0];
            const fieldNames = step.fields.map((f) => f.name);

            // Should have first_name and last_name but NOT full_name
            expect(fieldNames).to.include("first_name");
            expect(fieldNames).to.include("last_name");
            expect(fieldNames).to.not.include("full_name");

            // Verify first two fields are the name fields
            expect(step.fields[0].name).to.equal("first_name");
            expect(step.fields[1].name).to.equal("last_name");
        });
    });
    describe("when passed props with serviceOptions without any that need a date", () => {
        it("returns as expected", () => {
            const form = getContactFormFallback(
                {
                    capture: {
                        data: [...SIMPLE_BLUEPRINT.data],
                        serviceOptions: [
                            {
                                id: "schedule_maintenance",
                                label: "Schedule Maintenance",
                                requiresDate: false,
                            },
                            {
                                id: "contact_us",
                                label: "Contact Us",
                                requiresDate: false,
                            },
                        ],
                    },
                },
                { enablePreferredTime: true, service: "schedule_maintenance" },
            );

            expect(form).to.exist;

            //  console.log(JSON.stringify(form, null, 2));

            // get third step
            const step = form.steps[2];
            expect(step).to.exist;
            // service field and message field
            // make sure it has a condition
            expect(step.condition).to.equal("false");
        });
    });
    describe("when passed props that have serviceArea", () => {
        it("adds the out_of_service_area step", () => {
            const form = getContactFormFallback(
                { capture: BLUEPRINT_WITH_SERVICE_AREA_ZIP_CODES, enablePreferredTime: true },
                {},
            );
            expect(form).to.exist;

            //  console.log(JSON.stringify(form, null, 2));

            expect(form.steps).to.have.length(6);

            // make sure we added the header
            expect(form.header).to.have.length(6);
            expect(form.header[2].label).to.equal("Out of Service Area");
            expect(form.header[2].step).to.equal("out_of_service_area");

            // get the third step
            const step = form.steps[2];

            //  console.log(JSON.stringify(step, null, 2));
            expect(step).to.exist;
            expect(step.name).to.equal("out_of_service_area");
            // check the condition
            expect(step.condition).to.equal("!isInServiceArea(zip, ['22***', '20***'])");
        });
        it("adds ZIP_CODE format to zip field when present in blueprint data", () => {
            const form = getContactFormFallback(
                { capture: BLUEPRINT_WITH_SERVICE_AREA_ZIP_CODES, enablePreferredTime: true },
                {},
            );
            expect(form).to.exist;

            // Get the contact_info step (step 1)
            const contactInfoStep = form.steps[1];
            expect(contactInfoStep).to.exist;
            expect(contactInfoStep.name).to.equal("contact_info");

            // Find the zip field
            const zipField = contactInfoStep.fields.find((field) => field.name === "zip");
            expect(zipField).to.exist;
            expect(zipField?.name).to.equal("zip");
            if (zipField?.type === "TEXT") {
                expect((zipField as FormTextInput).format).to.equal("ZIP_CODE");
            }
        });
    });
    describe("when passed props with selection dataField", () => {
        it("creates a chips field with enum options", () => {
            const form = getContactFormFallback(
                {
                    capture: {
                        data: [
                            {
                                slotName: "full_name",
                                questionContentKey: "name",
                                type: "FULL_NAME",
                                required: true,
                                active: true,
                            },
                            {
                                slotName: "phone",
                                questionContentKey: "phone",
                                type: "PHONE",
                                required: true,
                                active: true,
                            },
                            {
                                slotName: "selection",
                                questionContentKey: "service_type",
                                type: "SELECTION",
                                required: true,
                                active: true,
                                title: "Select a Service",
                                enums: ["Solar Installation", "Roof Repair", "Gutter Cleaning"],
                                radio: true,
                            },
                        ],
                    },
                },
                { enablePreferredTime: true },
            );

            expect(form).to.exist;
            expect(form.steps).to.have.length(5);

            const step = form.steps[1]; // contact_info step in preferred time form
            expect(step).to.exist;
            // name, phone, selection (message is in step 0)
            expect(step.fields).to.have.length(3);

            // Find the selection field
            const selectionField = step.fields.find((field) => field.name === "selection");
            expect(selectionField).to.exist;
            expect(selectionField?.type).to.equal("CHIPS");

            if (selectionField?.type === "CHIPS") {
                const chipsField = selectionField as FormChipsInput;
                expect(chipsField.title).to.equal("Select a Service");
                expect(chipsField.mandatory).to.be.true;
                expect(chipsField.radio).to.be.true;
                expect(chipsField.items).to.have.length(3);

                expect(chipsField.items[0].label).to.equal("Solar Installation");
                expect(chipsField.items[0].id).to.equal("SOLAR INSTALLATION");
                expect(chipsField.items[1].label).to.equal("Roof Repair");
                expect(chipsField.items[1].id).to.equal("ROOF REPAIR");
                expect(chipsField.items[2].label).to.equal("Gutter Cleaning");
                expect(chipsField.items[2].id).to.equal("GUTTER CLEANING");
            }
        });
    });
    describe("when passed props with selection dataField without radio", () => {
        it("creates a chips field allowing multiple selection", () => {
            const form = getContactFormFallback(
                {
                    capture: {
                        data: [
                            {
                                slotName: "full_name",
                                questionContentKey: "name",
                                type: "FULL_NAME",
                                required: true,
                                active: true,
                            },
                            {
                                slotName: "phone",
                                questionContentKey: "phone",
                                type: "PHONE",
                                required: true,
                                active: true,
                            },
                            {
                                slotName: "selection",
                                questionContentKey: "interests",
                                type: "SELECTION",
                                required: false,
                                active: true,
                                enums: ["Solar", "Roofing", "Windows"],
                            },
                        ],
                    },
                },
                { enablePreferredTime: true },
            );

            expect(form).to.exist;

            const step = form.steps[1]; // contact_info step in preferred time form
            const selectionField = step.fields.find((field) => field.name === "selection");
            expect(selectionField).to.exist;

            if (selectionField?.type === "CHIPS") {
                const chipsField = selectionField as FormChipsInput;
                expect(chipsField.title).to.equal("Select an option"); // default title
                expect(chipsField.mandatory).to.be.false;
                expect(chipsField.radio).to.be.false; // default radio value
                expect(chipsField.items).to.have.length(3);
            }
        });
    });
    describe("with the business's own field titles", () => {
        const field = (type: ContactDataType, slotName: string, title?: string): DataDescriptorBase => ({
            type,
            slotName,
            title,
            questionContentKey: slotName,
            active: true,
        });
        const allFields = (form: MultistepForm) => {
            const fields: FormField[] = [];
            form.steps.forEach((step) => fields.push(...step.fields));
            return fields;
        };
        const labelled = (fields: DataDescriptorBase[], enablePreferredTime = true) =>
            allFields(getContactFormFallback({ capture: { data: fields } }, { enablePreferredTime }));

        const CASES: [ContactDataType, string, string][] = [
            ["FULL_NAME", "full_name", "Name"],
            ["FIRST_NAME", "first_name", "First Name"],
            ["LAST_NAME", "last_name", "Last Name"],
            ["PHONE", "phone", "Phone"],
            ["EMAIL", "email", "Email"],
            ["ZIP", "zip", "Zip Code"],
            ["ADDRESS", "address", "Address"],
            ["COMPANY", "company", "Company"],
            ["ORGANIZATION", "organization", "Organization"],
        ];

        CASES.forEach(([type, slotName, standard]) => {
            it(`labels ${type} with its title, and "${standard}" without one`, () => {
                const label = (fields: FormField[]) =>
                    (fields.find((f) => f.name === slotName) as FormTextInput).label;
                expect(label(labelled([field(type, slotName, "My label")]))).to.equal("My label");

                [undefined, "", "  "].forEach((title) => {
                    expect(label(labelled([field(type, slotName, title)]))).to.equal(standard);
                });
            });
        });

        it("titles the selection with its title, whatever its slot is called", () => {
            const titled = labelled([{ ...field("SELECTION", "new_selection", "Which system?"), enums: ["A"] }]);
            expect((titled.find((f) => f.name === "selection") as FormChipsInput).title).to.equal("Which system?");

            const blank = labelled([{ ...field("SELECTION", "new_selection", " "), enums: ["A"] }]);
            expect((blank.find((f) => f.name === "selection") as FormChipsInput).title).to.equal("Select an option");
        });

        it("heads the message box with its title on both forms", () => {
            [true, false].forEach((enablePreferredTime) => {
                const fields = labelled([field("MESSAGE", "message", "Tell us about the job")], enablePreferredTime);
                expect((fields.find((f) => f.name === "message") as FormTextInput).title).to.equal(
                    "Tell us about the job",
                );
            });
        });
    });
    describe("when checking confirmation fields", () => {
        it("includes zip confirmation card when zip field is present", () => {
            const form = getContactFormFallback({ capture: SIMPLE_BLUEPRINT }, { enablePreferredTime: true });

            expect(form).to.exist;
            expect(form.steps).to.have.length(5);

            const confirmationStep = form.steps[3]; // confirmation step
            expect(confirmationStep).to.exist;
            expect(confirmationStep.name).to.equal("confirmation");

            // Find the contact information condition card
            const contactInfoCard = confirmationStep.fields.find((field) => field.name === "confirmation_card_details");
            expect(contactInfoCard).to.exist;
            expect(contactInfoCard?.condition).to.include("!!zip");

            // Find the zip confirmation card
            const zipCard = confirmationStep.fields.find((field) => field.name === "confirmation_card_zip");
            expect(zipCard).to.exist;
            expect(zipCard?.type).to.equal("CARD");
            expect((zipCard as FormCardInput)?.text).to.equal("#{zip}");
            expect(zipCard?.condition).to.equal("!!zip");
        });
    });
    describe("when passed props with disclaimer", () => {
        it("adds disclaimer card to confirmation step", () => {
            const form = getContactFormFallback(
                { capture: SIMPLE_BLUEPRINT },
                {
                    enablePreferredTime: true,
                    disclaimer: {
                        text: "Estimates to replace heating and cooling systems are free of charge. Repair jobs include a diagnostic fee of $99*. Service agreement customers pay $0 diagnostic fee.",
                    },
                },
            );

            expect(form).to.exist;
            expect(form.steps).to.have.length(5);

            const confirmationStep = form.steps[3]; // confirmation step
            expect(confirmationStep).to.exist;
            expect(confirmationStep.name).to.equal("confirmation");

            // Find the disclaimer field
            const disclaimerField = confirmationStep.fields.find((field) => field.name === "confirmation_card3");
            expect(disclaimerField).to.exist;
            expect(disclaimerField?.type).to.equal("CARD");
            expect((disclaimerField as FormCardInput)?.text).to.equal(
                "Estimates to replace heating and cooling systems are free of charge. Repair jobs include a diagnostic fee of $99*. Service agreement customers pay $0 diagnostic fee.",
            );
            // expect(disclaimerField?.condition).to.equal("!!help_type && !help_type.includes('contact_us')");
        });

        it("adds disclaimer and consent checkbox when requireAccepted is true", () => {
            const form = getContactFormFallback(
                { capture: SIMPLE_BLUEPRINT },
                {
                    enablePreferredTime: true,
                    disclaimer: {
                        text: "Estimates to replace heating and cooling systems are free of charge. Repair jobs include a diagnostic fee of $99*. Service agreement customers pay $0 diagnostic fee.",
                        requireAccepted: true,
                    },
                },
            );

            // console.log(JSON.stringify(form, null, 2));

            expect(form).to.exist;
            const confirmationStep = form.steps[3]; // confirmation step
            expect(confirmationStep).to.exist;

            // Find the DISCLAIMER title field
            const titleField = confirmationStep.fields.find((field) => field.name === "confirmation_card3_disclaimer");
            expect(titleField).to.exist;
            expect(titleField?.type).to.equal("CARD");
            if (titleField?.type === "CARD") {
                expect((titleField as FormCardInput)?.text).to.equal("DISCLAIMER");
            }

            // Find the disclaimer field
            const disclaimerField = confirmationStep.fields.find((field) => field.name === "confirmation_card3");
            expect(disclaimerField).to.exist;
            expect(disclaimerField?.type).to.equal("CARD");
            if (disclaimerField?.type === "CARD") {
                expect((disclaimerField as FormCardInput)?.text).to.equal(
                    "Estimates to replace heating and cooling systems are free of charge. Repair jobs include a diagnostic fee of $99*. Service agreement customers pay $0 diagnostic fee.",
                );
            }

            // Find the consent checkbox field
            const consentField = confirmationStep.fields.find((field) => field.name === "consent_approval");
            expect(consentField).to.exist;
            expect(consentField?.type).to.equal("CHECK");
            expect(consentField?.mandatory).to.be.true;
            expect(consentField?.mandatoryError).to.equal('Please click "I agree" to submit your request.');
            // expect(consentField?.condition).to.equal("!!help_type && !help_type.includes('contact_us')");
        });

        it("adds disclaimer to contact-only form", () => {
            const form = getContactFormFallback(
                { capture: SIMPLE_BLUEPRINT },
                {
                    disclaimer: {
                        text: "This is a disclaimer for contact form.",
                    },
                },
            );

            expect(form).to.exist;
            expect(form.steps).to.have.length(2);

            const contactStep = form.steps[0]; // contact_info step
            expect(contactStep).to.exist;
            expect(contactStep.name).to.equal("contact_info");

            // Find the disclaimer field
            const disclaimerField = contactStep.fields.find(
                (field) => field.name === "confirmation_card3_disclaimer_text",
            );
            expect(disclaimerField).to.exist;
            expect(disclaimerField?.type).to.equal("CARD");
            expect((disclaimerField as FormCardInput)?.text).to.equal("This is a disclaimer for contact form.");
            // Contact-only form shouldn't have the condition
            expect(disclaimerField?.condition).to.be.undefined;
        });
    });
    describe("when passed turnOffFirstAvailableDay", () => {
        it("removes preferred_date field and makes dateTime mandatory", () => {
            const form = getContactFormFallback(
                {
                    capture: SIMPLE_BLUEPRINT,
                    turnOffFirstAvailableDay: true,
                },
                { enablePreferredTime: true },
            );

            expect(form).to.exist;
            expect(form.steps).to.have.length(5);

            const preferredTimeStep = form.steps[2]; // preferred_time step
            expect(preferredTimeStep).to.exist;
            expect(preferredTimeStep.name).to.equal("preferred_time");

            // Check that preferred_date field does not exist
            const preferredDateField = preferredTimeStep.fields.find((field) => field.name === "preferred_date");
            expect(preferredDateField).to.be.undefined;

            // Check that dateTime field exists and is mandatory without mandatoryGroup
            const dateTimeField = preferredTimeStep.fields.find((field) => field.name === "dateTime");
            expect(dateTimeField).to.exist;
            expect(dateTimeField?.mandatory).to.be.true;
            expect(dateTimeField?.mandatoryGroup).to.be.undefined;
            expect(dateTimeField?.mandatoryError).to.equal("Please select a date");
        });

        it("shows preferred_date chip when turnOffFirstAvailableDay is explicitly false (opt-in)", () => {
            const form = getContactFormFallback(
                {
                    capture: SIMPLE_BLUEPRINT,
                    turnOffFirstAvailableDay: false,
                },
                { enablePreferredTime: true },
            );

            expect(form).to.exist;

            const preferredTimeStep = form.steps[2]; // preferred_time step
            expect(preferredTimeStep).to.exist;

            // Check that preferred_date field exists
            const preferredDateField = preferredTimeStep.fields.find((field) => field.name === "preferred_date");
            expect(preferredDateField).to.exist;
            expect(preferredDateField?.type).to.equal("CHIPS");

            // Check that dateTime field has mandatoryGroup
            const dateTimeField = preferredTimeStep.fields.find((field) => field.name === "dateTime");
            expect(dateTimeField).to.exist;
            expect(dateTimeField?.mandatory).to.be.undefined;
            expect(dateTimeField?.mandatoryGroup).to.equal("date");
            expect(dateTimeField?.mandatoryError).to.equal("Please select either a date or first available date");
        });
    });
    describe("when turnOffFirstAvailableDay is not set (new default)", () => {
        const findStep = (form: MultistepForm, name: string) => form.steps.find((s) => s.name === name);

        it("omits preferred_date chip by default (data has no flag)", () => {
            const form = getContactFormFallback({ capture: SIMPLE_BLUEPRINT }, { enablePreferredTime: true });

            expect(form).to.exist;

            const preferredTimeStep = findStep(form, "preferred_time");
            expect(preferredTimeStep).to.exist;

            const preferredDateField = preferredTimeStep!.fields.find((field) => field.name === "preferred_date");
            expect(preferredDateField, "preferred_date chip should be hidden by default").to.be.undefined;
        });

        it("makes dateTime mandatory without a mandatoryGroup by default", () => {
            const form = getContactFormFallback({ capture: SIMPLE_BLUEPRINT }, { enablePreferredTime: true });

            const preferredTimeStep = findStep(form, "preferred_time");
            const dateTimeField = preferredTimeStep!.fields.find((field) => field.name === "dateTime");
            expect(dateTimeField).to.exist;
            expect(dateTimeField?.mandatory).to.be.true;
            expect(dateTimeField?.mandatoryGroup).to.be.undefined;
            expect(dateTimeField?.mandatoryError).to.equal("Please select a date");
        });

        it("omits preferred_date chip when data field is explicitly undefined", () => {
            const form = getContactFormFallback(
                {
                    capture: SIMPLE_BLUEPRINT,
                    turnOffFirstAvailableDay: undefined,
                },
                { enablePreferredTime: true },
            );

            const preferredTimeStep = findStep(form, "preferred_time");
            const preferredDateField = preferredTimeStep!.fields.find((field) => field.name === "preferred_date");
            expect(preferredDateField).to.be.undefined;
        });

        it("omits preferred_date chip when props has no flag and data has no flag", () => {
            const form = getContactFormFallback(
                { capture: SIMPLE_BLUEPRINT },
                { enablePreferredTime: true, turnOffFirstAvailableDay: undefined },
            );

            const preferredTimeStep = findStep(form, "preferred_time");
            const preferredDateField = preferredTimeStep!.fields.find((field) => field.name === "preferred_date");
            expect(preferredDateField).to.be.undefined;
        });

        it("respects explicit data.turnOffFirstAvailableDay=false even with no props flag (shows chip)", () => {
            const form = getContactFormFallback(
                {
                    capture: SIMPLE_BLUEPRINT,
                    turnOffFirstAvailableDay: false,
                },
                { enablePreferredTime: true },
            );

            const preferredTimeStep = findStep(form, "preferred_time");
            const preferredDateField = preferredTimeStep!.fields.find((field) => field.name === "preferred_date");
            expect(preferredDateField).to.exist;
            expect(preferredDateField?.type).to.equal("CHIPS");
        });

        it("respects explicit props.turnOffFirstAvailableDay=false over data.turnOffFirstAvailableDay=true (shows chip)", () => {
            const form = getContactFormFallback(
                {
                    capture: SIMPLE_BLUEPRINT,
                    turnOffFirstAvailableDay: true,
                },
                { enablePreferredTime: true, turnOffFirstAvailableDay: false },
            );

            const preferredTimeStep = findStep(form, "preferred_time");
            const preferredDateField = preferredTimeStep!.fields.find((field) => field.name === "preferred_date");
            expect(preferredDateField, "props.false should override data.true and show chip").to.exist;
        });

        // Edge case from PR #656 review: an explicit `undefined` on props clobbers
        // a `false` in data because `...props` spread copies own properties even
        // when their value is undefined. The merge in getContactFormFallback now
        // guards against this for turnOffFirstAvailableDay, so data wins.
        it("ignores explicit props.turnOffFirstAvailableDay=undefined when data.turnOffFirstAvailableDay=false (shows chip)", () => {
            const form = getContactFormFallback(
                {
                    capture: SIMPLE_BLUEPRINT,
                    turnOffFirstAvailableDay: false,
                },
                { enablePreferredTime: true, turnOffFirstAvailableDay: undefined },
            );

            const preferredTimeStep = findStep(form, "preferred_time");
            const preferredDateField = preferredTimeStep!.fields.find((field) => field.name === "preferred_date");
            expect(preferredDateField, "explicit undefined on props must not clobber a boolean from data").to.exist;
        });
    });
    describe("when passed showFirstAvailableDay (positively-named alias)", () => {
        const findStep = (form: MultistepForm, name: string) => form.steps.find((s) => s.name === name);

        it("shows preferred_date chip when showFirstAvailableDay is true", () => {
            const form = getContactFormFallback(
                {
                    capture: SIMPLE_BLUEPRINT,
                    showFirstAvailableDay: true,
                },
                { enablePreferredTime: true },
            );

            const preferredTimeStep = findStep(form, "preferred_time");
            const preferredDateField = preferredTimeStep!.fields.find((field) => field.name === "preferred_date");
            expect(preferredDateField).to.exist;
            expect(preferredDateField?.type).to.equal("CHIPS");

            const dateTimeField = preferredTimeStep!.fields.find((field) => field.name === "dateTime");
            expect(dateTimeField?.mandatoryGroup).to.equal("date");
        });

        it("hides preferred_date chip when showFirstAvailableDay is false", () => {
            const form = getContactFormFallback(
                {
                    capture: SIMPLE_BLUEPRINT,
                    showFirstAvailableDay: false,
                },
                { enablePreferredTime: true },
            );

            const preferredTimeStep = findStep(form, "preferred_time");
            const preferredDateField = preferredTimeStep!.fields.find((field) => field.name === "preferred_date");
            expect(preferredDateField).to.be.undefined;

            const dateTimeField = preferredTimeStep!.fields.find((field) => field.name === "dateTime");
            expect(dateTimeField?.mandatory).to.be.true;
            expect(dateTimeField?.mandatoryGroup).to.be.undefined;
        });

        it("takes precedence over turnOffFirstAvailableDay when both are set", () => {
            // showFirstAvailableDay=true overrides turnOffFirstAvailableDay=true → chip shown
            const formA = getContactFormFallback(
                {
                    capture: SIMPLE_BLUEPRINT,
                    showFirstAvailableDay: true,
                    turnOffFirstAvailableDay: true,
                },
                { enablePreferredTime: true },
            );
            const stepA = findStep(formA, "preferred_time");
            expect(stepA!.fields.find((f) => f.name === "preferred_date")).to.exist;

            // showFirstAvailableDay=false overrides turnOffFirstAvailableDay=false → chip hidden
            const formB = getContactFormFallback(
                {
                    capture: SIMPLE_BLUEPRINT,
                    showFirstAvailableDay: false,
                    turnOffFirstAvailableDay: false,
                },
                { enablePreferredTime: true },
            );
            const stepB = findStep(formB, "preferred_time");
            expect(stepB!.fields.find((f) => f.name === "preferred_date")).to.be.undefined;
        });

        it("falls back to turnOffFirstAvailableDay when showFirstAvailableDay is unset", () => {
            const form = getContactFormFallback(
                {
                    capture: SIMPLE_BLUEPRINT,
                    turnOffFirstAvailableDay: false,
                },
                { enablePreferredTime: true },
            );

            const preferredTimeStep = findStep(form, "preferred_time");
            const preferredDateField = preferredTimeStep!.fields.find((field) => field.name === "preferred_date");
            expect(preferredDateField).to.exist;
        });

        it("props.showFirstAvailableDay overrides data.showFirstAvailableDay", () => {
            const form = getContactFormFallback(
                {
                    capture: SIMPLE_BLUEPRINT,
                    showFirstAvailableDay: true,
                },
                { enablePreferredTime: true, showFirstAvailableDay: false },
            );

            const preferredTimeStep = findStep(form, "preferred_time");
            const preferredDateField = preferredTimeStep!.fields.find((field) => field.name === "preferred_date");
            expect(preferredDateField).to.be.undefined;
        });
    });
    describe("when passed preferredTimeOptions", () => {
        it("replaces default preferred_time items with custom options", () => {
            const customTimeOptions: SelectableItem[] = [
                { id: "morning_8am", label: "Morning (8:00 AM - 12:00 PM)" },
                { id: "afternoon_12pm", label: "Afternoon (12:00 PM - 5:00 PM)" },
                { id: "evening_5pm", label: "Evening (5:00 PM - 8:00 PM)" },
            ];

            const form = getContactFormFallback(
                {
                    capture: SIMPLE_BLUEPRINT,
                    preferredTimeOptions: customTimeOptions,
                },
                { enablePreferredTime: true },
            );

            expect(form).to.exist;

            const preferredTimeStep = form.steps[2]; // preferred_time step
            expect(preferredTimeStep).to.exist;

            // Find the preferred_time field
            const preferredTimeField = preferredTimeStep.fields.find((field) => field.name === "preferred_time");
            expect(preferredTimeField).to.exist;
            expect(preferredTimeField?.type).to.equal("CHIPS");

            if (preferredTimeField?.type === "CHIPS") {
                const chipsField = preferredTimeField as FormChipsInput;
                expect(chipsField.items).to.have.length(3);
                expect(chipsField.items[0].id).to.equal("morning_8am");
                expect(chipsField.items[0].label).to.equal("Morning (8:00 AM - 12:00 PM)");
                expect(chipsField.items[1].id).to.equal("afternoon_12pm");
                expect(chipsField.items[1].label).to.equal("Afternoon (12:00 PM - 5:00 PM)");
                expect(chipsField.items[2].id).to.equal("evening_5pm");
                expect(chipsField.items[2].label).to.equal("Evening (5:00 PM - 8:00 PM)");
            }
        });

        it("uses default options when preferredTimeOptions is not provided", () => {
            const form = getContactFormFallback({ capture: SIMPLE_BLUEPRINT }, { enablePreferredTime: true });

            expect(form).to.exist;

            const preferredTimeStep = form.steps[2]; // preferred_time step
            const preferredTimeField = preferredTimeStep.fields.find((field) => field.name === "preferred_time");
            expect(preferredTimeField).to.exist;

            if (preferredTimeField?.type === "CHIPS") {
                const chipsField = preferredTimeField as FormChipsInput;
                expect(chipsField.items).to.have.length(3);
                expect(chipsField.items[0].id).to.equal("first_available");
                expect(chipsField.items[0].label).to.equal("First Available Time");
                expect(chipsField.items[1].id).to.equal("morning");
                expect(chipsField.items[1].label).to.equal("Morning");
                expect(chipsField.items[2].id).to.equal("afternoon");
                expect(chipsField.items[2].label).to.equal("Afternoon");
            }
        });
    });
    describe("when both turnOffFirstAvailableDay and preferredTimeOptions are passed", () => {
        it("applies both configurations correctly", () => {
            const customTimeOptions: SelectableItem[] = [
                { id: "9am_12pm", label: "9 AM - 12 PM" },
                { id: "12pm_5pm", label: "12 PM - 5 PM" },
            ];

            const form = getContactFormFallback(
                {
                    capture: SIMPLE_BLUEPRINT,
                    turnOffFirstAvailableDay: true,
                    preferredTimeOptions: customTimeOptions,
                },
                { enablePreferredTime: true },
            );

            expect(form).to.exist;

            const preferredTimeStep = form.steps[2]; // preferred_time step
            expect(preferredTimeStep).to.exist;

            // Verify preferred_date field is removed
            const preferredDateField = preferredTimeStep.fields.find((field) => field.name === "preferred_date");
            expect(preferredDateField).to.be.undefined;

            // Verify dateTime is mandatory
            const dateTimeField = preferredTimeStep.fields.find((field) => field.name === "dateTime");
            expect(dateTimeField).to.exist;
            expect(dateTimeField?.mandatory).to.be.true;
            expect(dateTimeField?.mandatoryGroup).to.be.undefined;

            // Verify custom time options are used
            const preferredTimeField = preferredTimeStep.fields.find((field) => field.name === "preferred_time");
            expect(preferredTimeField).to.exist;

            if (preferredTimeField?.type === "CHIPS") {
                const chipsField = preferredTimeField as FormChipsInput;
                expect(chipsField.items).to.have.length(2);
                expect(chipsField.items[0].id).to.equal("9am_12pm");
                expect(chipsField.items[0].label).to.equal("9 AM - 12 PM");
                expect(chipsField.items[1].id).to.equal("12pm_5pm");
                expect(chipsField.items[1].label).to.equal("12 PM - 5 PM");
            }
        });
    });
    describe("when passed preferredTimeSchedule", () => {
        const SCHEDULE: TimeSlotSchedule = {
            timezone: "America/New_York",
            slotMinutes: 30,
            durationMinutes: 60,
            days: {
                monday: [{ start: "08:00", end: "17:00" }],
                tuesday: [
                    { start: "08:00", end: "12:00" },
                    { start: "13:00", end: "17:00" },
                ],
            },
            exceptions: [{ date: "2026-12-25", spans: [] }],
            leadTimeMinutes: 120,
            horizonDays: 45,
            capacity: { mode: "NONE" },
        };

        it("emits a single DATETIME field named preferred_time carrying the schedule", () => {
            const form = getContactFormFallback(
                {
                    capture: SIMPLE_BLUEPRINT,
                    preferredTimeSchedule: SCHEDULE,
                },
                { enablePreferredTime: true },
            );

            expect(form).to.exist;

            const preferredTimeStep = form.steps[2]; // preferred_time step
            expect(preferredTimeStep).to.exist;

            const dateTimeFields = preferredTimeStep.fields.filter((field) => field.type === "DATETIME");
            expect(dateTimeFields).to.have.length(1);

            const dateTimeField = dateTimeFields[0] as FormDateTimeInput;
            expect(dateTimeField.name).to.equal("preferred_time");
            expect(dateTimeField.mandatory).to.be.true;
            // carried verbatim
            expect(dateTimeField.schedule).to.deep.equal(SCHEDULE);
        });

        it("emits no preferred_time CHIPS field and no separate preferred date field", () => {
            const form = getContactFormFallback(
                {
                    capture: SIMPLE_BLUEPRINT,
                    preferredTimeSchedule: SCHEDULE,
                },
                { enablePreferredTime: true },
            );

            const preferredTimeStep = form.steps[2];

            const chipsTime = preferredTimeStep.fields.find(
                (field) => field.name === "preferred_time" && field.type === "CHIPS",
            );
            expect(chipsTime).to.be.undefined;

            // the DATE field and the "First Available Date" chips field are both owned by DATETIME now
            expect(preferredTimeStep.fields.find((field) => field.name === "dateTime")).to.be.undefined;
            expect(preferredTimeStep.fields.find((field) => field.name === "preferred_date")).to.be.undefined;
            expect(preferredTimeStep.fields.find((field) => field.type === "DATE")).to.be.undefined;
        });

        it("suppresses the date & time preference disclaimer card", () => {
            const form = getContactFormFallback(
                {
                    capture: SIMPLE_BLUEPRINT,
                    preferredTimeSchedule: SCHEDULE,
                },
                { enablePreferredTime: true },
            );

            const preferredTimeStep = form.steps[2];

            expect(preferredTimeStep.fields.find((field) => field.name === "time_request_note_card")).to.be.undefined;
            expect(preferredTimeStep.fields.find((field) => field.name === "card_time_preference")).to.be.undefined;
        });

        it("still renders the preferredTimeNotification card when provided", () => {
            const form = getContactFormFallback(
                {
                    capture: SIMPLE_BLUEPRINT,
                    preferredTimeSchedule: SCHEDULE,
                    preferredTimeNotification: "For emergency service, please call 1-800-555-0100",
                },
                { enablePreferredTime: true },
            );

            const preferredTimeStep = form.steps[2];
            const notification = preferredTimeStep.fields.find(
                (field) => field.name === "preferred_time_notification",
            ) as FormCardInput;
            expect(notification).to.exist;
            expect(notification.text).to.equal("For emergency service, please call 1-800-555-0100");
        });

        it("accepts the schedule from props as well as from data", () => {
            const form = getContactFormFallback(
                { capture: SIMPLE_BLUEPRINT },
                { enablePreferredTime: true, preferredTimeSchedule: SCHEDULE },
            );

            const preferredTimeStep = form.steps[2];
            const dateTimeField = preferredTimeStep.fields.find(
                (field) => field.type === "DATETIME",
            ) as FormDateTimeInput;
            expect(dateTimeField).to.exist;
            expect(dateTimeField.schedule).to.deep.equal(SCHEDULE);
        });

        it("pins dateFieldName to preferred_date so the review step conditions still resolve", () => {
            const form = getContactFormFallback(
                {
                    capture: SIMPLE_BLUEPRINT,
                    preferredTimeSchedule: SCHEDULE,
                },
                { enablePreferredTime: true },
            );

            const dateTimeField = form.steps[2].fields.find((field) => field.type === "DATETIME") as FormDateTimeInput;
            // The confirmation step below reads #{preferred_date}; the DATETIME field is what
            // supplies it now, so the name is pinned rather than left to the widget default.
            expect(dateTimeField.dateFieldName).to.equal("preferred_date");
        });

        it("keeps the review step date & time confirmation cards on the schedule branch", () => {
            const form = getContactFormFallback(
                {
                    capture: SIMPLE_BLUEPRINT,
                    preferredTimeSchedule: SCHEDULE,
                },
                { enablePreferredTime: true },
            );

            const confirmationStep = form.steps[3];
            expect(confirmationStep.name).to.equal("confirmation");

            // preferred_date and preferred_time are both submitted by the DATETIME field, so the
            // card that renders "#{preferred_date}, #{preferred_time}" is the one that fires.
            const dateWithTime = confirmationStep.fields.find(
                (field) => field.name === "confirmation_card1_display_preferred_date_with_preferred_time",
            ) as FormCardInput;
            expect(dateWithTime).to.exist;
            expect(dateWithTime.condition).to.equal("!!preferred_date && preferred_time?.length > 0");
            expect(dateWithTime.text).to.equal("#{preferred_date}, #{preferred_time}");

            // the "or" card only fires when a DATE field also contributed one, which never
            // happens on this branch
            const orCard = confirmationStep.fields.find(
                (field) => field.name === "confirmation_card1_display_date_or_display",
            ) as FormCardInput;
            expect(orCard).to.exist;
            expect(orCard.condition).to.equal("!!dateTime && !!preferred_date && preferred_time?.length > 0");

            // the review-step "someone will contact you to confirm" message still fires
            const confirmationMessage = confirmationStep.fields.find(
                (field) => field.name === "preferred_time_confirmation_message",
            ) as FormCardInput;
            expect(confirmationMessage).to.exist;
            expect(confirmationMessage.condition).to.equal(
                "(!!dateTime || !!preferred_date) && preferred_time?.length > 0",
            );
        });

        it("ignores showFirstAvailableDay on the schedule branch", () => {
            const form = getContactFormFallback(
                {
                    capture: SIMPLE_BLUEPRINT,
                    preferredTimeSchedule: SCHEDULE,
                    showFirstAvailableDay: true,
                },
                { enablePreferredTime: true },
            );

            const preferredTimeStep = form.steps[2];
            expect(preferredTimeStep.fields.find((field) => field.name === "preferred_date")).to.be.undefined;
            expect(preferredTimeStep.fields.filter((field) => field.type === "DATETIME")).to.have.length(1);
        });

        // #741: when the CRM sets schedulingDisabled the widget hides the DATETIME field, so the
        // review step must render nothing date-related for a submission with no date or time.
        it("conditions every review-step date & time card on a submitted date or time", () => {
            const form = getContactFormFallback(
                {
                    capture: SIMPLE_BLUEPRINT,
                    preferredTimeSchedule: SCHEDULE,
                },
                { enablePreferredTime: true },
            );

            const confirmationStep = form.steps[3];
            const dateTimeCards = confirmationStep.fields.filter(
                (field) =>
                    /date|time|important/i.test(field.name) ||
                    /preferred_|dateTime/.test((field as FormCardInput).text || ""),
            );
            expect(dateTimeCards).to.not.be.empty;

            dateTimeCards.forEach((field) => {
                expect(field.condition, field.name).to.match(/dateTime|preferred_date|preferred_time/);
            });
        });
    });
    describe("when both preferredTimeOptions and preferredTimeSchedule are passed", () => {
        it("lets the schedule win and ignores preferredTimeOptions", () => {
            const schedule: TimeSlotSchedule = {
                timezone: "America/Chicago",
                offerings: [
                    { label: "Morning (8:00 AM - 12:00 PM)", start: "08:00", end: "12:00" },
                    { start: "13:00" },
                ],
            };

            const form = getContactFormFallback(
                {
                    capture: SIMPLE_BLUEPRINT,
                    preferredTimeOptions: [
                        { id: "morning_8am", label: "Morning (8:00 AM - 12:00 PM)" },
                        { id: "afternoon_12pm", label: "Afternoon (12:00 PM - 5:00 PM)" },
                    ],
                    preferredTimeSchedule: schedule,
                },
                { enablePreferredTime: true },
            );

            const preferredTimeStep = form.steps[2];

            const preferredTimeField = preferredTimeStep.fields.find((field) => field.name === "preferred_time");
            expect(preferredTimeField).to.exist;
            expect(preferredTimeField?.type).to.equal("DATETIME");
            expect((preferredTimeField as FormDateTimeInput).schedule).to.deep.equal(schedule);

            // no chips field survived
            expect(
                preferredTimeStep.fields.filter((field) => field.type === "CHIPS" && field.name === "preferred_time"),
            ).to.have.length(0);
        });
    });
    describe("when preferredTimeSchedule is not passed", () => {
        it("keeps the existing chips + date behaviour", () => {
            const form = getContactFormFallback({ capture: SIMPLE_BLUEPRINT }, { enablePreferredTime: true });

            const preferredTimeStep = form.steps[2];

            expect(preferredTimeStep.fields.filter((field) => field.type === "DATETIME")).to.have.length(0);

            const dateField = preferredTimeStep.fields.find((field) => field.name === "dateTime");
            expect(dateField).to.exist;
            expect(dateField?.type).to.equal("DATE");

            const preferredTimeField = preferredTimeStep.fields.find(
                (field) => field.name === "preferred_time",
            ) as FormChipsInput;
            expect(preferredTimeField).to.exist;
            expect(preferredTimeField.type).to.equal("CHIPS");
            expect(preferredTimeField.items).to.deep.equal(DEFAULT_PREFERRED_TIME_ITEMS);
            // Explicit windows, so the widget can hold back a blocked morning (#749)
            expect(
                (preferredTimeField.items as SelectableItem[]).map(({ id, startTime, endTime }) => ({
                    id,
                    startTime,
                    endTime,
                })),
            ).to.deep.equal([
                { id: "first_available", startTime: undefined, endTime: undefined },
                { id: "morning", startTime: "08:00", endTime: "12:00" },
                { id: "afternoon", startTime: "12:00", endTime: "17:00" },
            ]);

            expect(preferredTimeStep.fields.find((field) => field.name === "card_time_preference")).to.exist;
            expect(preferredTimeStep.fields.find((field) => field.name === "time_request_note_card")).to.exist;
        });
    });
    describe("when passed preferredDateConfirmationText", () => {
        it("uses custom confirmation text instead of default", () => {
            const customText = "Our team will reach out to you within 24 hours to confirm your appointment.";

            const form = getContactFormFallback(
                {
                    capture: SIMPLE_BLUEPRINT,
                    preferredDateConfirmationText: customText,
                },
                { enablePreferredTime: true },
            );

            expect(form).to.exist;

            const confirmationStep = form.steps[3]; // confirmation step
            expect(confirmationStep).to.exist;
            expect(confirmationStep.name).to.equal("confirmation");

            // Find the preferred_time_confirmation_message field
            const confirmationMessageField = confirmationStep.fields.find(
                (field) => field.name === "preferred_time_confirmation_message",
            );
            expect(confirmationMessageField).to.exist;
            expect(confirmationMessageField?.type).to.equal("CARD");

            if (confirmationMessageField?.type === "CARD") {
                const cardField = confirmationMessageField as FormCardInput;
                expect(cardField.text).to.equal(customText);
            }
        });

        it("uses default text when preferredDateConfirmationText is not provided", () => {
            const form = getContactFormFallback({ capture: SIMPLE_BLUEPRINT }, { enablePreferredTime: true });

            expect(form).to.exist;

            const confirmationStep = form.steps[3]; // confirmation step
            const confirmationMessageField = confirmationStep.fields.find(
                (field) => field.name === "preferred_time_confirmation_message",
            );
            expect(confirmationMessageField).to.exist;

            if (confirmationMessageField?.type === "CARD") {
                const cardField = confirmationMessageField as FormCardInput;
                // Check for the default text (note: there's a typo "son" instead of "soon" in the original)
                expect(cardField.text).to.equal(
                    "Someone from our team will contact you soon to confirm the date & time as well as additional details",
                );
            }
        });

        it("merges preferredDateConfirmationText from ContactCaptureData", () => {
            const customText = "We will confirm your preferred date and time shortly.";

            const form = getContactFormFallback(
                {
                    capture: SIMPLE_BLUEPRINT,
                    preferredDateConfirmationText: customText,
                    enablePreferredTime: true,
                },
                {},
            );

            expect(form).to.exist;

            const confirmationStep = form.steps[3];
            const confirmationMessageField = confirmationStep.fields.find(
                (field) => field.name === "preferred_time_confirmation_message",
            );
            expect(confirmationMessageField).to.exist;

            if (confirmationMessageField?.type === "CARD") {
                const cardField = confirmationMessageField as FormCardInput;
                expect(cardField.text).to.equal(customText);
            }
        });
    });
    describe("edge cases", () => {
        describe("preferredTimeOptions with empty array", () => {
            it("handles empty array gracefully by using default options", () => {
                const form = getContactFormFallback(
                    {
                        capture: SIMPLE_BLUEPRINT,
                        preferredTimeOptions: [],
                    },
                    { enablePreferredTime: true },
                );

                expect(form).to.exist;

                const preferredTimeStep = form.steps[2];
                const preferredTimeField = preferredTimeStep.fields.find((field) => field.name === "preferred_time");
                expect(preferredTimeField).to.exist;

                if (preferredTimeField?.type === "CHIPS") {
                    const chipsField = preferredTimeField as FormChipsInput;
                    // Should use default options when empty array is provided
                    expect(chipsField.items).to.have.length(3);
                    expect(chipsField.items[0].id).to.equal("first_available");
                }
            });
        });

        describe("service ID with special characters", () => {
            it("sanitizes service IDs with special characters", () => {
                const form = getContactFormFallback(
                    {
                        capture: {
                            data: SIMPLE_BLUEPRINT.data,
                            serviceOptions: [
                                {
                                    id: "schedule'maintenance",
                                    label: "Schedule Maintenance",
                                    requiresDate: true,
                                },
                                {
                                    id: "contact_us",
                                    label: "Contact Us",
                                    requiresDate: false,
                                },
                            ],
                        },
                    },
                    { enablePreferredTime: true },
                );

                expect(form).to.exist;

                const preferredTimeStep = form.steps.find((s) => s.name === "preferred_time");
                expect(preferredTimeStep).to.exist;

                // Check that the condition is properly sanitized
                const condition = preferredTimeStep.condition;
                expect(condition).to.exist;
                // The single quote should be removed
                expect(condition).to.equal("help_type.includes('schedulemaintenance')");
            });

            it("uses 'true' condition when all services require a date", () => {
                const form = getContactFormFallback(
                    {
                        capture: {
                            data: SIMPLE_BLUEPRINT.data,
                            serviceOptions: [
                                {
                                    id: "schedule-now",
                                    label: "Schedule Now",
                                    requiresDate: true,
                                },
                                {
                                    id: "schedule-service",
                                    label: "Schedule Service",
                                    requiresDate: true,
                                },
                            ],
                        },
                    },
                    { enablePreferredTime: true },
                );

                expect(form).to.exist;

                const preferredTimeStep = form.steps.find((s) => s.name === "preferred_time");
                expect(preferredTimeStep).to.exist;
                // Always show preferred time when all services require a date
                expect(preferredTimeStep.condition).to.equal("true");
            });

            it("sanitizes preselected service with special characters", () => {
                const form = getContactFormFallback(
                    { capture: SIMPLE_BLUEPRINT },
                    { enablePreferredTime: true, service: "schedule<script>alert('xss')</script>visit" },
                );

                expect(form).to.exist;

                const step = form.steps[0];
                const chipItem = step.fields[0];

                if (chipItem.type === "CHIPS") {
                    const items = (chipItem as FormChipsInput).items;
                    // Should have sanitized the service ID
                    const serviceItem = items.find((item) => (item as SelectableItem).selected);
                    expect(serviceItem).to.exist;
                    // Special characters should be removed, leaving only alphanumeric, underscores, and hyphens
                    expect(serviceItem?.id).to.equal("schedulescriptalertxssscriptvisit");
                }
            });
        });

        describe("turnOffFirstAvailableDay without enablePreferredTime", () => {
            it("does not affect contact-only form", () => {
                const form = getContactFormFallback(
                    {
                        capture: SIMPLE_BLUEPRINT,
                        turnOffFirstAvailableDay: true,
                    },
                    { enablePreferredTime: false },
                );

                expect(form).to.exist;
                expect(form.name).to.equal("contact_us_only");
                expect(form.steps).to.have.length(2);
            });
        });

        describe("preferredTimeOptions with single option", () => {
            it("handles single time option correctly", () => {
                const customTimeOptions: SelectableItem[] = [{ id: "anytime", label: "Any Time" }];

                const form = getContactFormFallback(
                    {
                        capture: SIMPLE_BLUEPRINT,
                        preferredTimeOptions: customTimeOptions,
                    },
                    { enablePreferredTime: true },
                );

                expect(form).to.exist;

                const preferredTimeStep = form.steps[2];
                const preferredTimeField = preferredTimeStep.fields.find((field) => field.name === "preferred_time");
                expect(preferredTimeField).to.exist;

                if (preferredTimeField?.type === "CHIPS") {
                    const chipsField = preferredTimeField as FormChipsInput;
                    expect(chipsField.items).to.have.length(1);
                    expect(chipsField.items[0].id).to.equal("anytime");
                    expect(chipsField.items[0].label).to.equal("Any Time");
                }
            });
        });

        describe("props immutability", () => {
            it("does not mutate input props object", () => {
                const originalProps: FormResponseProps = { enablePreferredTime: false };
                const propsCopy = { ...originalProps };

                getContactFormFallback(
                    {
                        capture: SIMPLE_BLUEPRINT,
                        enablePreferredTime: true,
                        turnOffFirstAvailableDay: true,
                    },
                    originalProps,
                );

                // Original props should not be mutated
                expect(originalProps.enablePreferredTime).to.equal(propsCopy.enablePreferredTime);
                expect(originalProps.turnOffFirstAvailableDay).to.be.undefined;
            });
        });
    });
    describe("when passed firstPageInputType configuration", () => {
        describe('with firstPageInputType: "dropdown"', () => {
            it("renders service selection as DROPDOWN instead of CHIPS", () => {
                const form = getContactFormFallback(
                    {
                        capture: SIMPLE_BLUEPRINT,
                        firstPageInputType: "dropdown",
                    },
                    { enablePreferredTime: true },
                );

                expect(form).to.exist;
                expect(form.steps).to.have.length(5);

                const serviceRequestStep = form.steps[0];
                expect(serviceRequestStep).to.exist;
                expect(serviceRequestStep.name).to.equal("service_request");

                // The header names the step; no second heading under it
                expect(serviceRequestStep.title).to.be.undefined;
                expect(form.header[0].label).to.equal("What can we help you with?");

                // Should have 2 fields: help_type (dropdown) and message
                expect(serviceRequestStep.fields).to.have.length(2);

                // First field should be the dropdown
                const helpTypeField = serviceRequestStep.fields[0];
                expect(helpTypeField.name).to.equal("help_type");
                expect(helpTypeField.type).to.equal("DROPDOWN");
                expect(helpTypeField.mandatory).to.be.true;
                expect(helpTypeField.title).to.be.undefined; // No title on the field itself

                // Verify it has items
                if (helpTypeField.type === "DROPDOWN") {
                    const dropdownField = helpTypeField as FormDropdownInput;
                    expect(dropdownField.items).to.have.length(3);
                    expect(dropdownField.items[0].id).to.equal("schedule_visit");
                    expect(dropdownField.items[0].label).to.equal("Schedule Visit");
                }

                // Verify message field still exists
                const messageField = serviceRequestStep.fields[1];
                expect(messageField.name).to.equal("message");
                expect(messageField.type).to.equal("TEXT");
            });

            it("works with custom serviceOptions", () => {
                const form = getContactFormFallback(
                    {
                        capture: {
                            ...SIMPLE_BLUEPRINT,
                            serviceOptions: [
                                { id: "service_a", label: "Service A" },
                                { id: "service_b", label: "Service B" },
                            ],
                        },
                        firstPageInputType: "dropdown",
                    },
                    { enablePreferredTime: true },
                );

                expect(form).to.exist;

                const serviceRequestStep = form.steps[0];
                const helpTypeField = serviceRequestStep.fields[0];

                expect(helpTypeField.type).to.equal("DROPDOWN");
                if (helpTypeField.type === "DROPDOWN") {
                    const dropdownField = helpTypeField as FormDropdownInput;
                    expect(dropdownField.items).to.have.length(2);
                    expect(dropdownField.items[0].id).to.equal("service_a");
                    expect(dropdownField.items[1].id).to.equal("service_b");
                }
            });

            it("does not have radio property on DROPDOWN field", () => {
                const form = getContactFormFallback(
                    {
                        capture: SIMPLE_BLUEPRINT,
                        firstPageInputType: "dropdown",
                    },
                    { enablePreferredTime: true },
                );

                const serviceRequestStep = form.steps[0];
                const helpTypeField = serviceRequestStep.fields[0];

                expect(helpTypeField.type).to.equal("DROPDOWN");
                // DROPDOWN fields don't have radio property
                expect((helpTypeField as any).radio).to.be.undefined;
            });

            it("sets maxLength on DROPDOWN field for freeform input", () => {
                const form = getContactFormFallback(
                    {
                        capture: SIMPLE_BLUEPRINT,
                        firstPageInputType: "dropdown",
                    },
                    { enablePreferredTime: true },
                );

                const serviceRequestStep = form.steps[0];
                const helpTypeField = serviceRequestStep.fields[0] as FormDropdownInput;

                expect(helpTypeField.type).to.equal("DROPDOWN");
                expect(helpTypeField.maxLength).to.equal(1500);
            });
        });

        describe("with default firstPageInputType (chips)", () => {
            it("renders service selection as CHIPS by default", () => {
                const form = getContactFormFallback(
                    {
                        capture: SIMPLE_BLUEPRINT,
                    },
                    { enablePreferredTime: true },
                );

                expect(form).to.exist;

                const serviceRequestStep = form.steps[0];
                const helpTypeField = serviceRequestStep.fields[0];

                expect(helpTypeField.name).to.equal("help_type");
                expect(helpTypeField.type).to.equal("CHIPS");

                if (helpTypeField.type === "CHIPS") {
                    const chipsField = helpTypeField as FormChipsInput;
                    expect(chipsField.radio).to.be.true;
                    expect(chipsField.items).to.have.length(3);
                }
            });
        });
    });

    describe("when passed showFirstPageMessage configuration", () => {
        describe("with showFirstPageMessage: false", () => {
            it("hides the message field from the first page", () => {
                const form = getContactFormFallback(
                    {
                        capture: SIMPLE_BLUEPRINT,
                        showFirstPageMessage: false,
                    },
                    { enablePreferredTime: true },
                );

                expect(form).to.exist;
                expect(form.steps).to.have.length(5);

                const serviceRequestStep = form.steps[0];
                expect(serviceRequestStep).to.exist;
                expect(serviceRequestStep.name).to.equal("service_request");

                // Should only have 1 field: help_type (chips)
                expect(serviceRequestStep.fields).to.have.length(1);

                const helpTypeField = serviceRequestStep.fields[0];
                expect(helpTypeField.name).to.equal("help_type");
                expect(helpTypeField.type).to.equal("CHIPS");

                // Verify no message field
                const messageField = serviceRequestStep.fields.find((field) => field.name === "message");
                expect(messageField).to.be.undefined;
            });

            it("only affects preferred time form, not contact-only form", () => {
                const form = getContactFormFallback(
                    {
                        capture: SIMPLE_BLUEPRINT,
                        showFirstPageMessage: false,
                    },
                    { enablePreferredTime: false },
                );

                expect(form).to.exist;
                expect(form.name).to.equal("contact_us_only");
                expect(form.steps).to.have.length(2);

                const contactStep = form.steps[0];
                expect(contactStep).to.exist;

                // Contact-only form should still have message field
                const messageField = contactStep.fields.find((field) => field.name === "message");
                expect(messageField).to.exist;
                expect(messageField?.type).to.equal("TEXT");
            });
        });

        describe("with showFirstPageMessage: true (explicit)", () => {
            it("shows the message field on the first page", () => {
                const form = getContactFormFallback(
                    {
                        capture: SIMPLE_BLUEPRINT,
                        showFirstPageMessage: true,
                    },
                    { enablePreferredTime: true },
                );

                expect(form).to.exist;

                const serviceRequestStep = form.steps[0];
                expect(serviceRequestStep.fields).to.have.length(2);

                const messageField = serviceRequestStep.fields[1];
                expect(messageField.name).to.equal("message");
                expect(messageField.type).to.equal("TEXT");
            });
        });

        describe("with default showFirstPageMessage (undefined)", () => {
            it("shows the message field by default", () => {
                const form = getContactFormFallback(
                    {
                        capture: SIMPLE_BLUEPRINT,
                    },
                    { enablePreferredTime: true },
                );

                expect(form).to.exist;

                const serviceRequestStep = form.steps[0];
                expect(serviceRequestStep.fields).to.have.length(2);

                const messageField = serviceRequestStep.fields[1];
                expect(messageField.name).to.equal("message");
                expect(messageField.type).to.equal("TEXT");
            });
        });
    });

    describe("when passed both firstPageInputType and showFirstPageMessage", () => {
        it("applies both configurations correctly (dropdown without message)", () => {
            const form = getContactFormFallback(
                {
                    capture: SIMPLE_BLUEPRINT,
                    firstPageInputType: "dropdown",
                    showFirstPageMessage: false,
                },
                { enablePreferredTime: true },
            );

            expect(form).to.exist;
            expect(form.steps).to.have.length(5);

            const serviceRequestStep = form.steps[0];
            expect(serviceRequestStep).to.exist;

            // The header names the step; no second heading under it
            expect(serviceRequestStep.title).to.be.undefined;
            expect(form.header[0].label).to.equal("What can we help you with?");

            // Should have 1 field: help_type (dropdown) only
            expect(serviceRequestStep.fields).to.have.length(1);

            const helpTypeField = serviceRequestStep.fields[0];
            expect(helpTypeField.name).to.equal("help_type");
            expect(helpTypeField.type).to.equal("DROPDOWN");
            expect(helpTypeField.mandatory).to.be.true;

            // Verify no message field
            const messageField = serviceRequestStep.fields.find((field) => field.name === "message");
            expect(messageField).to.be.undefined;
        });

        it("applies both configurations correctly (dropdown with message)", () => {
            const form = getContactFormFallback(
                {
                    capture: SIMPLE_BLUEPRINT,
                    firstPageInputType: "dropdown",
                    showFirstPageMessage: true,
                },
                { enablePreferredTime: true },
            );

            expect(form).to.exist;

            const serviceRequestStep = form.steps[0];
            expect(serviceRequestStep.fields).to.have.length(2);

            // First field is the dropdown
            const helpTypeField = serviceRequestStep.fields[0];
            expect(helpTypeField.type).to.equal("DROPDOWN");

            // Second field is the message
            const messageField = serviceRequestStep.fields[1];
            expect(messageField.name).to.equal("message");
            expect(messageField.type).to.equal("TEXT");
        });

        it("applies both configurations correctly (chips without message)", () => {
            const form = getContactFormFallback(
                {
                    capture: SIMPLE_BLUEPRINT,
                    firstPageInputType: "chips",
                    showFirstPageMessage: false,
                },
                { enablePreferredTime: true },
            );

            expect(form).to.exist;

            const serviceRequestStep = form.steps[0];
            expect(serviceRequestStep.fields).to.have.length(1);

            const helpTypeField = serviceRequestStep.fields[0];
            expect(helpTypeField.type).to.equal("CHIPS");

            const messageField = serviceRequestStep.fields.find((field) => field.name === "message");
            expect(messageField).to.be.undefined;
        });
    });

    describe("when configurations are passed through ContactCaptureData", () => {
        it("merges firstPageInputType from data into props", () => {
            const response = getFormResponse(
                {
                    capture: SIMPLE_BLUEPRINT,
                    enablePreferredTime: true,
                    firstPageInputType: "dropdown",
                },
                {},
            );

            expect(response).to.exist;

            const form =
                response && Array.isArray(response.displays) && response?.displays?.length > 0
                    ? response.displays[0]
                    : undefined;
            expect(form).to.exist;

            expect(isMultistepForm(form)).to.be.true;

            if (isMultistepForm(form)) {
                const serviceRequestStep = form.steps[0];
                const helpTypeField = serviceRequestStep.fields[0];
                expect(helpTypeField.type).to.equal("DROPDOWN");
            }
        });

        it("merges showFirstPageMessage from data into props", () => {
            const response = getFormResponse(
                {
                    capture: SIMPLE_BLUEPRINT,
                    enablePreferredTime: true,
                    showFirstPageMessage: false,
                },
                {},
            );

            expect(response).to.exist;

            const form =
                response && Array.isArray(response.displays) && response?.displays?.length > 0
                    ? response.displays[0]
                    : undefined;
            expect(form).to.exist;

            expect(isMultistepForm(form)).to.be.true;

            if (isMultistepForm(form)) {
                const serviceRequestStep = form.steps[0];
                expect(serviceRequestStep.fields).to.have.length(1);
                expect(serviceRequestStep.fields[0].name).to.equal("help_type");
            }
        });

        it("props override data when both are provided", () => {
            const response = getFormResponse(
                {
                    capture: SIMPLE_BLUEPRINT,
                    enablePreferredTime: true,
                    firstPageInputType: "chips",
                },
                {
                    firstPageInputType: "dropdown",
                },
            );

            expect(response).to.exist;

            const form =
                response && Array.isArray(response.displays) && response?.displays?.length > 0
                    ? response.displays[0]
                    : undefined;

            expect(isMultistepForm(form)).to.be.true;

            if (isMultistepForm(form)) {
                const serviceRequestStep = form.steps[0];
                const helpTypeField = serviceRequestStep.fields[0];
                // Props should win
                expect(helpTypeField.type).to.equal("DROPDOWN");
            }
        });

        it("merges both new configurations from data", () => {
            const response = getFormResponse(
                {
                    capture: SIMPLE_BLUEPRINT,
                    enablePreferredTime: true,
                    firstPageInputType: "dropdown",
                    showFirstPageMessage: false,
                },
                {},
            );

            expect(response).to.exist;

            const form =
                response && Array.isArray(response.displays) && response?.displays?.length > 0
                    ? response.displays[0]
                    : undefined;

            expect(isMultistepForm(form)).to.be.true;

            if (isMultistepForm(form)) {
                const serviceRequestStep = form.steps[0];
                // Should have 1 field: dropdown only (no message)
                expect(serviceRequestStep.fields).to.have.length(1);
                expect(serviceRequestStep.fields[0].type).to.equal("DROPDOWN");
            }
        });
    });
    describe("when passed serviceSelectionTitle configuration", () => {
        describe("with custom serviceSelectionTitle", () => {
            it("uses custom title for CHIPS field", () => {
                const form = getContactFormFallback(
                    {
                        capture: SIMPLE_BLUEPRINT,
                        serviceSelectionTitle: "How can we assist you today?",
                    },
                    { enablePreferredTime: true },
                );

                expect(form).to.exist;

                const serviceRequestStep = form.steps[0];
                const helpTypeField = serviceRequestStep.fields[0];

                expect(helpTypeField.name).to.equal("help_type");
                expect(helpTypeField.type).to.equal("CHIPS");
                expect(helpTypeField.title).to.equal("How can we assist you today?");
            });

            it("uses custom title for DROPDOWN field", () => {
                const form = getContactFormFallback(
                    {
                        capture: SIMPLE_BLUEPRINT,
                        firstPageInputType: "dropdown",
                        serviceSelectionTitle: "What type of service do you need?",
                    },
                    { enablePreferredTime: true },
                );

                expect(form).to.exist;

                const serviceRequestStep = form.steps[0];

                // For dropdown, the header names the step
                expect(serviceRequestStep.title).to.be.undefined;
                expect(form.header[0].label).to.equal("What type of service do you need?");

                const helpTypeField = serviceRequestStep.fields[0];
                expect(helpTypeField.name).to.equal("help_type");
                expect(helpTypeField.type).to.equal("DROPDOWN");
                expect(helpTypeField.title).to.be.undefined; // No title on dropdown field itself
            });

            it("applies custom title across different configurations", () => {
                const form = getContactFormFallback(
                    {
                        capture: SIMPLE_BLUEPRINT,
                        firstPageInputType: "dropdown",
                        showFirstPageMessage: false,
                        serviceSelectionTitle: "Select your service:",
                    },
                    { enablePreferredTime: true },
                );

                expect(form).to.exist;

                const serviceRequestStep = form.steps[0];
                expect(serviceRequestStep.fields).to.have.length(1); // Just dropdown

                // The header names the step
                expect(serviceRequestStep.title).to.be.undefined;
                expect(form.header[0].label).to.equal("Select your service:");
            });
        });

        describe("with default serviceSelectionTitle", () => {
            it("uses default title when not specified", () => {
                const form = getContactFormFallback(
                    {
                        capture: SIMPLE_BLUEPRINT,
                    },
                    { enablePreferredTime: true },
                );

                expect(form).to.exist;

                const serviceRequestStep = form.steps[0];
                const helpTypeField = serviceRequestStep.fields[0];

                expect(helpTypeField.title).to.equal("What can we help you with?");
            });

            it("uses default title for dropdown when not specified", () => {
                const form = getContactFormFallback(
                    {
                        capture: SIMPLE_BLUEPRINT,
                        firstPageInputType: "dropdown",
                    },
                    { enablePreferredTime: true },
                );

                expect(form).to.exist;

                const serviceRequestStep = form.steps[0];

                // For dropdown, the header names the step
                expect(serviceRequestStep.title).to.be.undefined;
                expect(form.header[0].label).to.equal("What can we help you with?");

                const helpTypeField = serviceRequestStep.fields[0];
                expect(helpTypeField.type).to.equal("DROPDOWN");
                expect(helpTypeField.title).to.be.undefined;
            });
        });

        describe("when passed through ContactCaptureData", () => {
            it("merges serviceSelectionTitle from data into props", () => {
                const response = getFormResponse(
                    {
                        capture: SIMPLE_BLUEPRINT,
                        enablePreferredTime: true,
                        serviceSelectionTitle: "Choose your service:",
                    },
                    {},
                );

                expect(response).to.exist;

                const form =
                    response && Array.isArray(response.displays) && response?.displays?.length > 0
                        ? response.displays[0]
                        : undefined;
                expect(form).to.exist;

                expect(isMultistepForm(form)).to.be.true;

                if (isMultistepForm(form)) {
                    const serviceRequestStep = form.steps[0];
                    const helpTypeField = serviceRequestStep.fields[0];
                    expect(helpTypeField.title).to.equal("Choose your service:");
                }
            });

            it("props override data when both are provided", () => {
                const response = getFormResponse(
                    {
                        capture: SIMPLE_BLUEPRINT,
                        enablePreferredTime: true,
                        serviceSelectionTitle: "From data",
                    },
                    {
                        serviceSelectionTitle: "From props",
                    },
                );

                expect(response).to.exist;

                const form =
                    response && Array.isArray(response.displays) && response?.displays?.length > 0
                        ? response.displays[0]
                        : undefined;

                expect(isMultistepForm(form)).to.be.true;

                if (isMultistepForm(form)) {
                    const serviceRequestStep = form.steps[0];
                    const helpTypeField = serviceRequestStep.fields[0];
                    // Props should win
                    expect(helpTypeField.title).to.equal("From props");
                }
            });
        });

        describe("when fields have undefined active property", () => {
            it("excludes fields without active property set (should not default to true)", () => {
                // This test validates the fix for the bug where fields without the active property
                // were incorrectly included in the form when using active !== false logic
                const form = getContactFormFallback(
                    {
                        capture: {
                            data: [
                                {
                                    slotName: "full_name",
                                    questionContentKey: "name",
                                    type: "FULL_NAME",
                                    required: true,
                                    active: true, // explicitly true - should be included
                                },
                                {
                                    slotName: "phone",
                                    questionContentKey: "phone",
                                    type: "PHONE",
                                    required: true,
                                    active: true, // explicitly true - should be included
                                },
                                {
                                    slotName: "email",
                                    questionContentKey: "email",
                                    type: "EMAIL",
                                    required: false,
                                    active: false, // explicitly false - should be excluded
                                },
                                {
                                    slotName: "address",
                                    questionContentKey: "address",
                                    type: "ADDRESS",
                                    required: true,
                                    // active property not set (undefined) - should be excluded
                                },
                                {
                                    slotName: "selection",
                                    questionContentKey: "selection",
                                    type: "SELECTION",
                                    enums: ["Option 1", "Option 2"],
                                    // active property not set (undefined) - should be excluded
                                },
                            ],
                        },
                    },
                    { enablePreferredTime: true },
                );

                expect(form).to.exist;
                expect(form.steps).to.have.length(5);

                const contactInfoStep = form.steps[1]; // contact_info step in preferred time form
                expect(contactInfoStep).to.exist;

                // Should only have 2 fields: full_name and phone (both with active: true)
                // email (active: false), address (active: undefined), and selection (active: undefined) should be excluded
                expect(contactInfoStep.fields).to.have.length(2);

                const fieldNames = contactInfoStep.fields.map((field) => field.name);
                expect(fieldNames).to.include("full_name");
                expect(fieldNames).to.include("phone");
                expect(fieldNames).to.not.include("email");
                expect(fieldNames).to.not.include("address");
                expect(fieldNames).to.not.include("selection");
            });

            it("excludes fields without active property in contact-only form", () => {
                const form = getContactFormFallback(
                    {
                        capture: {
                            data: [
                                {
                                    slotName: "full_name",
                                    questionContentKey: "name",
                                    type: "FULL_NAME",
                                    required: true,
                                    active: true,
                                },
                                {
                                    slotName: "phone",
                                    questionContentKey: "phone",
                                    type: "PHONE",
                                    required: true,
                                    active: true,
                                },
                                {
                                    slotName: "zip",
                                    questionContentKey: "zip",
                                    type: "ZIP",
                                    // active not set - should be excluded
                                },
                            ],
                        },
                    },
                    { enablePreferredTime: false },
                );

                expect(form).to.exist;
                expect(form.name).to.equal("contact_us_only");

                const contactStep = form.steps[0];
                expect(contactStep).to.exist;

                // Should have: full_name, phone, message (4 fields)
                // zip should be excluded because active is not set
                expect(contactStep.fields).to.have.length(3);

                const fieldNames = contactStep.fields.map((field) => field.name);
                expect(fieldNames).to.include("full_name");
                expect(fieldNames).to.include("phone");
                expect(fieldNames).to.include("message");
                expect(fieldNames).to.not.include("zip");
            });
        });

        describe("maxLength validation", () => {
            describe("when using default contact fields", () => {
                it("sets maxLength on full_name field", () => {
                    const form = getContactFormFallback({ capture: SIMPLE_BLUEPRINT }, {});
                    expect(form).to.exist;

                    const contactStep = form.steps[0];
                    const nameField = contactStep.fields.find((field) => field.name === "full_name");
                    expect(nameField).to.exist;
                    if (nameField?.type === "TEXT") {
                        expect((nameField as FormTextInput).maxLength).to.equal(100);
                    }
                });

                it("sets maxLength on phone field", () => {
                    const form = getContactFormFallback({ capture: SIMPLE_BLUEPRINT }, {});
                    expect(form).to.exist;

                    const contactStep = form.steps[0];
                    const phoneField = contactStep.fields.find((field) => field.name === "phone");
                    expect(phoneField).to.exist;
                    if (phoneField?.type === "TEXT") {
                        expect((phoneField as FormTextInput).maxLength).to.equal(15);
                    }
                });

                it("sets maxLength on email field", () => {
                    const form = getContactFormFallback({ capture: SIMPLE_BLUEPRINT }, {});
                    expect(form).to.exist;

                    const contactStep = form.steps[0];
                    const emailField = contactStep.fields.find((field) => field.name === "email");
                    expect(emailField).to.exist;
                    if (emailField?.type === "TEXT") {
                        expect((emailField as FormTextInput).maxLength).to.equal(254);
                    }
                });

                it("sets maxLength on message field", () => {
                    const form = getContactFormFallback({ capture: SIMPLE_BLUEPRINT }, {});
                    expect(form).to.exist;

                    const contactStep = form.steps[0];
                    const messageField = contactStep.fields.find((field) => field.name === "message");
                    expect(messageField).to.exist;
                    if (messageField?.type === "TEXT") {
                        expect((messageField as FormTextInput).maxLength).to.equal(1500);
                    }
                });
            });

            describe("when using preferred time form", () => {
                it("sets maxLength on all contact fields in preferred time form", () => {
                    const form = getContactFormFallback(
                        {
                            capture: SIMPLE_BLUEPRINT,
                            enablePreferredTime: true,
                        },
                        {},
                    );

                    expect(form).to.exist;
                    expect(form.steps).to.have.length(5);

                    // Check message field on first page (service_request)
                    const serviceRequestStep = form.steps[0];
                    const messageField = serviceRequestStep.fields.find((field) => field.name === "message");
                    expect(messageField).to.exist;
                    if (messageField?.type === "TEXT") {
                        expect((messageField as FormTextInput).maxLength).to.equal(1500);
                    }

                    // Check contact fields on second page (contact_info)
                    const contactInfoStep = form.steps[1];

                    const nameField = contactInfoStep.fields.find((field) => field.name === "full_name");
                    expect(nameField).to.exist;
                    if (nameField?.type === "TEXT") {
                        expect((nameField as FormTextInput).maxLength).to.equal(100);
                    }

                    const phoneField = contactInfoStep.fields.find((field) => field.name === "phone");
                    expect(phoneField).to.exist;
                    if (phoneField?.type === "TEXT") {
                        expect((phoneField as FormTextInput).maxLength).to.equal(15);
                    }

                    const emailField = contactInfoStep.fields.find((field) => field.name === "email");
                    expect(emailField).to.exist;
                    if (emailField?.type === "TEXT") {
                        expect((emailField as FormTextInput).maxLength).to.equal(254);
                    }
                });

                it("sets maxLength on zip field when included", () => {
                    const form = getContactFormFallback(
                        {
                            capture: BLUEPRINT_WITH_SERVICE_AREA_ZIP_CODES,
                            enablePreferredTime: true,
                        },
                        {},
                    );

                    expect(form).to.exist;

                    const contactInfoStep = form.steps[1];
                    const zipField = contactInfoStep.fields.find((field) => field.name === "zip");
                    expect(zipField).to.exist;
                    if (zipField?.type === "TEXT") {
                        expect((zipField as FormTextInput).maxLength).to.equal(10);
                    }
                });

                it("sets maxLength on address field when included", () => {
                    const form = getContactFormFallback(
                        {
                            capture: {
                                data: [
                                    ...SIMPLE_BLUEPRINT.data,
                                    {
                                        questionContentKey: "address",
                                        slotName: "address",
                                        type: "ADDRESS",
                                        required: true,
                                        active: true,
                                    },
                                ],
                            },
                            enablePreferredTime: true,
                        },
                        {},
                    );

                    expect(form).to.exist;

                    const contactInfoStep = form.steps[1];
                    const addressField = contactInfoStep.fields.find((field) => field.name === "address");
                    expect(addressField).to.exist;
                    if (addressField?.type === "TEXT") {
                        expect((addressField as FormTextInput).maxLength).to.equal(500);
                    }
                });
            });

            describe("when using custom blueprint data", () => {
                it("sets maxLength from DEFAULT_CONTACT_FIELDS when fields are auto-added", () => {
                    const form = getContactFormFallback(
                        {
                            capture: {
                                data: [],
                            },
                            enablePreferredTime: true,
                        },
                        {},
                    );

                    expect(form).to.exist;

                    const contactInfoStep = form.steps[1];

                    // When no custom data is provided, default fields should be used with maxLength
                    const nameField = contactInfoStep.fields.find((field) => field.name === "full_name");
                    expect(nameField).to.exist;
                    if (nameField?.type === "TEXT") {
                        expect((nameField as FormTextInput).maxLength).to.equal(100);
                    }

                    const phoneField = contactInfoStep.fields.find((field) => field.name === "phone");
                    expect(phoneField).to.exist;
                    if (phoneField?.type === "TEXT") {
                        expect((phoneField as FormTextInput).maxLength).to.equal(15);
                    }
                });
            });

            describe("when message field is on first page", () => {
                it("sets maxLength on message field when showFirstPageMessage is true", () => {
                    const form = getContactFormFallback(
                        {
                            capture: SIMPLE_BLUEPRINT,
                            enablePreferredTime: true,
                            showFirstPageMessage: true,
                        },
                        {},
                    );

                    expect(form).to.exist;

                    const serviceRequestStep = form.steps[0];
                    const messageField = serviceRequestStep.fields.find((field) => field.name === "message");
                    expect(messageField).to.exist;
                    if (messageField?.type === "TEXT") {
                        expect((messageField as FormTextInput).maxLength).to.equal(1500);
                    }
                });

                it("does not have message field when showFirstPageMessage is false", () => {
                    const form = getContactFormFallback(
                        {
                            capture: SIMPLE_BLUEPRINT,
                            enablePreferredTime: true,
                            showFirstPageMessage: false,
                        },
                        {},
                    );

                    expect(form).to.exist;

                    const serviceRequestStep = form.steps[0];
                    const messageField = serviceRequestStep.fields.find((field) => field.name === "message");
                    expect(messageField).to.be.undefined;
                });
            });

            describe("when using DEFAULT_CONTACT_FIELDS directly", () => {
                it("has maxLength defined on all default fields", () => {
                    const response = getFormResponse(
                        {
                            enablePreferredTime: true,
                            capture: { data: [] },
                        },
                        {},
                    );

                    expect(response).to.exist;

                    const form =
                        response && Array.isArray(response.displays) && response?.displays?.length > 0
                            ? response.displays[0]
                            : undefined;
                    expect(form).to.exist;

                    expect(isMultistepForm(form)).to.be.true;

                    if (isMultistepForm(form)) {
                        const contactInfoStep = form.steps[1];
                        expect(contactInfoStep).to.exist;

                        // Verify all default fields have maxLength
                        const nameField = contactInfoStep.fields.find((field) => field.name === "full_name");
                        expect(nameField).to.exist;
                        if (nameField?.type === "TEXT") {
                            expect((nameField as FormTextInput).maxLength).to.equal(100);
                        }

                        const phoneField = contactInfoStep.fields.find((field) => field.name === "phone");
                        expect(phoneField).to.exist;
                        if (phoneField?.type === "TEXT") {
                            expect((phoneField as FormTextInput).maxLength).to.equal(15);
                        }

                        const emailField = contactInfoStep.fields.find((field) => field.name === "email");
                        expect(emailField).to.exist;
                        if (emailField?.type === "TEXT") {
                            expect((emailField as FormTextInput).maxLength).to.equal(254);
                        }

                        const zipField = contactInfoStep.fields.find((field) => field.name === "zip");
                        expect(zipField).to.exist;
                        if (zipField?.type === "TEXT") {
                            expect((zipField as FormTextInput).maxLength).to.equal(10);
                        }
                    }
                });
            });
        });

        describe("messageMaxLength", () => {
            describe("default value", () => {
                it("exports DEFAULT_MESSAGE_MAX_LENGTH constant as 1500", () => {
                    expect(DEFAULT_MESSAGE_MAX_LENGTH).to.equal(1500);
                });

                it("uses default maxLength (1500) for message field in contact-only form", () => {
                    const form = getContactFormFallback({ capture: SIMPLE_BLUEPRINT }, {});
                    expect(form).to.exist;

                    const contactStep = form.steps[0];
                    const messageField = contactStep.fields.find((field) => field.name === "message");
                    expect(messageField).to.exist;
                    if (messageField?.type === "TEXT") {
                        expect((messageField as FormTextInput).maxLength).to.equal(DEFAULT_MESSAGE_MAX_LENGTH);
                    }
                });

                it("uses default maxLength (1500) for message field in preferred time form", () => {
                    const form = getContactFormFallback(
                        {
                            capture: SIMPLE_BLUEPRINT,
                            enablePreferredTime: true,
                        },
                        {},
                    );

                    const serviceRequestStep = form.steps[0];
                    const messageField = serviceRequestStep.fields.find((field) => field.name === "message");
                    expect(messageField).to.exist;
                    if (messageField?.type === "TEXT") {
                        expect((messageField as FormTextInput).maxLength).to.equal(DEFAULT_MESSAGE_MAX_LENGTH);
                    }
                });

                it("uses default maxLength (1500) for DROPDOWN help_type field", () => {
                    const form = getContactFormFallback(
                        {
                            capture: SIMPLE_BLUEPRINT,
                            firstPageInputType: "dropdown",
                        },
                        { enablePreferredTime: true },
                    );

                    const serviceRequestStep = form.steps[0];
                    const helpTypeField = serviceRequestStep.fields[0] as FormDropdownInput;
                    expect(helpTypeField.type).to.equal("DROPDOWN");
                    expect(helpTypeField.maxLength).to.equal(DEFAULT_MESSAGE_MAX_LENGTH);
                });
            });

            describe("custom value via props", () => {
                it("allows custom maxLength for message field via props", () => {
                    const customMaxLength = 3000;
                    const form = getContactFormFallback(
                        { capture: SIMPLE_BLUEPRINT },
                        { messageMaxLength: customMaxLength },
                    );

                    const contactStep = form.steps[0];
                    const messageField = contactStep.fields.find((field) => field.name === "message");
                    expect(messageField).to.exist;
                    if (messageField?.type === "TEXT") {
                        expect((messageField as FormTextInput).maxLength).to.equal(customMaxLength);
                    }
                });

                it("allows custom maxLength for message field in preferred time form via props", () => {
                    const customMaxLength = 500;
                    const form = getContactFormFallback(
                        {
                            capture: SIMPLE_BLUEPRINT,
                            enablePreferredTime: true,
                        },
                        { messageMaxLength: customMaxLength },
                    );

                    const serviceRequestStep = form.steps[0];
                    const messageField = serviceRequestStep.fields.find((field) => field.name === "message");
                    expect(messageField).to.exist;
                    if (messageField?.type === "TEXT") {
                        expect((messageField as FormTextInput).maxLength).to.equal(customMaxLength);
                    }
                });

                it("allows custom maxLength for DROPDOWN help_type field via props", () => {
                    const customMaxLength = 2500;
                    const form = getContactFormFallback(
                        {
                            capture: SIMPLE_BLUEPRINT,
                            firstPageInputType: "dropdown",
                        },
                        { enablePreferredTime: true, messageMaxLength: customMaxLength },
                    );

                    const serviceRequestStep = form.steps[0];
                    const helpTypeField = serviceRequestStep.fields[0] as FormDropdownInput;
                    expect(helpTypeField.type).to.equal("DROPDOWN");
                    expect(helpTypeField.maxLength).to.equal(customMaxLength);
                });

                it("applies same custom maxLength to both message and DROPDOWN fields", () => {
                    const customMaxLength = 800;
                    const form = getContactFormFallback(
                        {
                            capture: SIMPLE_BLUEPRINT,
                            firstPageInputType: "dropdown",
                        },
                        { enablePreferredTime: true, messageMaxLength: customMaxLength, showFirstPageMessage: true },
                    );

                    const serviceRequestStep = form.steps[0];

                    // Check DROPDOWN field
                    const helpTypeField = serviceRequestStep.fields[0] as FormDropdownInput;
                    expect(helpTypeField.type).to.equal("DROPDOWN");
                    expect(helpTypeField.maxLength).to.equal(customMaxLength);

                    // Check message field
                    const messageField = serviceRequestStep.fields.find((field) => field.name === "message");
                    expect(messageField).to.exist;
                    if (messageField?.type === "TEXT") {
                        expect((messageField as FormTextInput).maxLength).to.equal(customMaxLength);
                    }
                });
            });

            describe("custom value via data.capture.messageMaxLength", () => {
                it("propagates messageMaxLength from capture blueprint", () => {
                    const customMaxLength = 2000;
                    const form = getContactFormFallback(
                        {
                            capture: {
                                ...SIMPLE_BLUEPRINT,
                                messageMaxLength: customMaxLength,
                            },
                        },
                        {},
                    );

                    const contactStep = form.steps[0];
                    const messageField = contactStep.fields.find((field) => field.name === "message");
                    expect(messageField).to.exist;
                    if (messageField?.type === "TEXT") {
                        expect((messageField as FormTextInput).maxLength).to.equal(customMaxLength);
                    }
                });

                it("propagates messageMaxLength from capture blueprint in preferred time form", () => {
                    const customMaxLength = 1000;
                    const form = getContactFormFallback(
                        {
                            capture: {
                                ...SIMPLE_BLUEPRINT,
                                messageMaxLength: customMaxLength,
                            },
                            enablePreferredTime: true,
                        },
                        {},
                    );

                    const serviceRequestStep = form.steps[0];
                    const messageField = serviceRequestStep.fields.find((field) => field.name === "message");
                    expect(messageField).to.exist;
                    if (messageField?.type === "TEXT") {
                        expect((messageField as FormTextInput).maxLength).to.equal(customMaxLength);
                    }
                });

                it("propagates messageMaxLength to DROPDOWN field from capture blueprint", () => {
                    const customMaxLength = 1800;
                    const form = getContactFormFallback(
                        {
                            capture: {
                                ...SIMPLE_BLUEPRINT,
                                messageMaxLength: customMaxLength,
                            },
                            firstPageInputType: "dropdown",
                            enablePreferredTime: true,
                        },
                        {},
                    );

                    const serviceRequestStep = form.steps[0];
                    const helpTypeField = serviceRequestStep.fields[0] as FormDropdownInput;
                    expect(helpTypeField.type).to.equal("DROPDOWN");
                    expect(helpTypeField.maxLength).to.equal(customMaxLength);
                });
            });

            describe("props override data.capture.messageMaxLength", () => {
                it("props messageMaxLength overrides capture blueprint messageMaxLength", () => {
                    const dataMaxLength = 2000;
                    const propsMaxLength = 500;
                    const form = getContactFormFallback(
                        {
                            capture: {
                                ...SIMPLE_BLUEPRINT,
                                messageMaxLength: dataMaxLength,
                            },
                        },
                        { messageMaxLength: propsMaxLength },
                    );

                    const contactStep = form.steps[0];
                    const messageField = contactStep.fields.find((field) => field.name === "message");
                    expect(messageField).to.exist;
                    if (messageField?.type === "TEXT") {
                        // Props should win
                        expect((messageField as FormTextInput).maxLength).to.equal(propsMaxLength);
                    }
                });

                it("props messageMaxLength overrides capture blueprint in preferred time form", () => {
                    const dataMaxLength = 3000;
                    const propsMaxLength = 750;
                    const form = getContactFormFallback(
                        {
                            capture: {
                                ...SIMPLE_BLUEPRINT,
                                messageMaxLength: dataMaxLength,
                            },
                            enablePreferredTime: true,
                        },
                        { messageMaxLength: propsMaxLength },
                    );

                    const serviceRequestStep = form.steps[0];
                    const messageField = serviceRequestStep.fields.find((field) => field.name === "message");
                    expect(messageField).to.exist;
                    if (messageField?.type === "TEXT") {
                        // Props should win
                        expect((messageField as FormTextInput).maxLength).to.equal(propsMaxLength);
                    }
                });

                it("props messageMaxLength overrides capture blueprint for DROPDOWN field", () => {
                    const dataMaxLength = 2500;
                    const propsMaxLength = 1200;
                    const form = getContactFormFallback(
                        {
                            capture: {
                                ...SIMPLE_BLUEPRINT,
                                messageMaxLength: dataMaxLength,
                            },
                            firstPageInputType: "dropdown",
                            enablePreferredTime: true,
                        },
                        { messageMaxLength: propsMaxLength },
                    );

                    const serviceRequestStep = form.steps[0];
                    const helpTypeField = serviceRequestStep.fields[0] as FormDropdownInput;
                    expect(helpTypeField.type).to.equal("DROPDOWN");
                    // Props should win
                    expect(helpTypeField.maxLength).to.equal(propsMaxLength);
                });
            });

            describe("via getFormResponse", () => {
                it("passes messageMaxLength from data through to form", () => {
                    const customMaxLength = 2500;
                    const response = getFormResponse(
                        {
                            capture: {
                                ...SIMPLE_BLUEPRINT,
                                messageMaxLength: customMaxLength,
                            },
                        },
                        {},
                    );

                    expect(response).to.exist;

                    const form =
                        response && Array.isArray(response.displays) && response?.displays?.length > 0
                            ? response.displays[0]
                            : undefined;

                    expect(isMultistepForm(form)).to.be.true;

                    if (isMultistepForm(form)) {
                        const contactStep = form.steps[0];
                        const messageField = contactStep.fields.find((field) => field.name === "message");
                        expect(messageField).to.exist;
                        if (messageField?.type === "TEXT") {
                            expect((messageField as FormTextInput).maxLength).to.equal(customMaxLength);
                        }
                    }
                });

                it("passes messageMaxLength from props through to form", () => {
                    const customMaxLength = 600;
                    const response = getFormResponse(
                        {
                            capture: SIMPLE_BLUEPRINT,
                        },
                        { messageMaxLength: customMaxLength },
                    );

                    expect(response).to.exist;

                    const form =
                        response && Array.isArray(response.displays) && response?.displays?.length > 0
                            ? response.displays[0]
                            : undefined;

                    expect(isMultistepForm(form)).to.be.true;

                    if (isMultistepForm(form)) {
                        const contactStep = form.steps[0];
                        const messageField = contactStep.fields.find((field) => field.name === "message");
                        expect(messageField).to.exist;
                        if (messageField?.type === "TEXT") {
                            expect((messageField as FormTextInput).maxLength).to.equal(customMaxLength);
                        }
                    }
                });

                it("props messageMaxLength overrides data in getFormResponse", () => {
                    const dataMaxLength = 3000;
                    const propsMaxLength = 400;
                    const response = getFormResponse(
                        {
                            capture: {
                                ...SIMPLE_BLUEPRINT,
                                messageMaxLength: dataMaxLength,
                            },
                        },
                        { messageMaxLength: propsMaxLength },
                    );

                    expect(response).to.exist;

                    const form =
                        response && Array.isArray(response.displays) && response?.displays?.length > 0
                            ? response.displays[0]
                            : undefined;

                    expect(isMultistepForm(form)).to.be.true;

                    if (isMultistepForm(form)) {
                        const contactStep = form.steps[0];
                        const messageField = contactStep.fields.find((field) => field.name === "message");
                        expect(messageField).to.exist;
                        if (messageField?.type === "TEXT") {
                            // Props should win
                            expect((messageField as FormTextInput).maxLength).to.equal(propsMaxLength);
                        }
                    }
                });
            });

            describe("edge cases", () => {
                it("allows very small maxLength value", () => {
                    const form = getContactFormFallback({ capture: SIMPLE_BLUEPRINT }, { messageMaxLength: 50 });

                    const contactStep = form.steps[0];
                    const messageField = contactStep.fields.find((field) => field.name === "message");
                    expect(messageField).to.exist;
                    if (messageField?.type === "TEXT") {
                        expect((messageField as FormTextInput).maxLength).to.equal(50);
                    }
                });

                it("allows very large maxLength value", () => {
                    const form = getContactFormFallback({ capture: SIMPLE_BLUEPRINT }, { messageMaxLength: 10000 });

                    const contactStep = form.steps[0];
                    const messageField = contactStep.fields.find((field) => field.name === "message");
                    expect(messageField).to.exist;
                    if (messageField?.type === "TEXT") {
                        expect((messageField as FormTextInput).maxLength).to.equal(10000);
                    }
                });

                it("uses default when messageMaxLength is undefined in both data and props", () => {
                    const form = getContactFormFallback({ capture: SIMPLE_BLUEPRINT }, {});

                    const contactStep = form.steps[0];
                    const messageField = contactStep.fields.find((field) => field.name === "message");
                    expect(messageField).to.exist;
                    if (messageField?.type === "TEXT") {
                        expect((messageField as FormTextInput).maxLength).to.equal(DEFAULT_MESSAGE_MAX_LENGTH);
                    }
                });

                it("messageMaxLength does not affect other field maxLengths", () => {
                    const customMaxLength = 999;
                    const form = getContactFormFallback(
                        {
                            capture: SIMPLE_BLUEPRINT,
                        },
                        { messageMaxLength: customMaxLength },
                    );

                    const contactStep = form.steps[0];

                    // Message field should use custom maxLength
                    const messageField = contactStep.fields.find((field) => field.name === "message");
                    expect(messageField).to.exist;
                    if (messageField?.type === "TEXT") {
                        expect((messageField as FormTextInput).maxLength).to.equal(customMaxLength);
                    }

                    // Other fields should keep their original maxLengths
                    const nameField = contactStep.fields.find((field) => field.name === "full_name");
                    expect(nameField).to.exist;
                    if (nameField?.type === "TEXT") {
                        expect((nameField as FormTextInput).maxLength).to.equal(100); // Original maxLength
                    }

                    const phoneField = contactStep.fields.find((field) => field.name === "phone");
                    expect(phoneField).to.exist;
                    if (phoneField?.type === "TEXT") {
                        expect((phoneField as FormTextInput).maxLength).to.equal(15); // Original maxLength
                    }

                    const emailField = contactStep.fields.find((field) => field.name === "email");
                    expect(emailField).to.exist;
                    if (emailField?.type === "TEXT") {
                        expect((emailField as FormTextInput).maxLength).to.equal(254); // Original maxLength
                    }
                });
            });
        });

        describe("preferredTimeNotification", () => {
            it("adds notification card at top of preferred time step when provided", () => {
                const notificationText = "For emergency service, please call 1-800-555-0100";
                const form = getContactFormFallback(
                    {
                        capture: SIMPLE_BLUEPRINT,
                        preferredTimeNotification: notificationText,
                    },
                    { enablePreferredTime: true },
                );

                expect(form).to.exist;

                const preferredTimeStep = form.steps[2]; // preferred_time step
                expect(preferredTimeStep).to.exist;
                expect(preferredTimeStep.fields).to.exist;

                // First field should be the notification card
                const notificationField = preferredTimeStep.fields[0];
                expect(notificationField).to.exist;
                expect(notificationField.name).to.equal("preferred_time_notification");
                expect(notificationField.type).to.equal("CARD");

                if (notificationField.type === "CARD") {
                    const cardField = notificationField as FormCardInput;
                    expect(cardField.text).to.equal(notificationText);
                    expect(cardField.variant).to.equal("body1");
                    expect(cardField.style).to.exist;
                    const style = cardField.style as any;
                    expect(style?.backgroundColor).to.equal("#FFF3CD");
                    expect(style?.border).to.equal("1px solid #FFE69C");
                    expect(style?.fontWeight).to.equal("500");
                    expect(style?.color).to.equal("#664D03");
                }
            });

            it("does not add notification card when not provided", () => {
                const form = getContactFormFallback(
                    {
                        capture: SIMPLE_BLUEPRINT,
                    },
                    { enablePreferredTime: true },
                );

                expect(form).to.exist;

                const preferredTimeStep = form.steps[2]; // preferred_time step
                expect(preferredTimeStep).to.exist;

                // Verify notification field doesn't exist
                const notificationField = preferredTimeStep.fields.find(
                    (field) => field.name === "preferred_time_notification",
                );
                expect(notificationField).to.be.undefined;
            });

            it("passes preferredTimeNotification from data through mergedProps", () => {
                const notificationText = "Appointments subject to technician availability";
                const response = getFormResponse(
                    {
                        capture: SIMPLE_BLUEPRINT,
                        enablePreferredTime: true,
                        preferredTimeNotification: notificationText,
                    },
                    {},
                );

                expect(response).to.exist;

                const form =
                    response && Array.isArray(response.displays) && response?.displays?.length > 0
                        ? response.displays[0]
                        : undefined;

                expect(isMultistepForm(form)).to.be.true;

                if (isMultistepForm(form)) {
                    const preferredTimeStep = form.steps[2];
                    const notificationField = preferredTimeStep.fields.find(
                        (field) => field.name === "preferred_time_notification",
                    );
                    expect(notificationField).to.exist;
                    expect(notificationField?.type).to.equal("CARD");

                    if (notificationField?.type === "CARD") {
                        const cardField = notificationField as FormCardInput;
                        expect(cardField.text).to.equal(notificationText);
                    }
                }
            });

            it("props override data when both are provided", () => {
                const response = getFormResponse(
                    {
                        capture: SIMPLE_BLUEPRINT,
                        enablePreferredTime: true,
                        preferredTimeNotification: "From data",
                    },
                    {
                        preferredTimeNotification: "From props",
                    },
                );

                expect(response).to.exist;

                const form =
                    response && Array.isArray(response.displays) && response?.displays?.length > 0
                        ? response.displays[0]
                        : undefined;

                expect(isMultistepForm(form)).to.be.true;

                if (isMultistepForm(form)) {
                    const preferredTimeStep = form.steps[2];
                    const notificationField = preferredTimeStep.fields.find(
                        (field) => field.name === "preferred_time_notification",
                    );

                    if (notificationField?.type === "CARD") {
                        const cardField = notificationField as FormCardInput;
                        // Props should win
                        expect(cardField.text).to.equal("From props");
                    }
                }
            });
        });
    });

    describe("mandatoryGroup on phone and email from capture.data", () => {
        it("applies mandatoryGroup contact_method when both phone and email are present and not individually required", () => {
            const form = getContactFormFallback(
                {
                    capture: {
                        data: [
                            {
                                slotName: "full_name",
                                active: true,
                                type: "FULL_NAME" as const,
                                questionContentKey: "NameQuestionContent",
                                required: true,
                            },
                            {
                                slotName: "phone",
                                active: true,
                                type: "PHONE" as const,
                                questionContentKey: "PhoneQuestionContent",
                                required: false,
                            },
                            {
                                slotName: "email",
                                active: true,
                                type: "EMAIL" as const,
                                questionContentKey: "EmailQuestionContent",
                                required: false,
                            },
                            {
                                slotName: "zip",
                                active: true,
                                type: "ZIP" as const,
                                questionContentKey: "ZipQuestionContent",
                                required: true,
                            },
                        ],
                    },
                },
                {},
            );

            const contactStep = form.steps[0];
            const phoneField = contactStep.fields.find((f) => f.name === "phone");
            const emailField = contactStep.fields.find((f) => f.name === "email");

            expect(phoneField).to.exist;
            expect(emailField).to.exist;
            expect((phoneField as any).mandatoryGroup).to.equal("contact_method");
            expect((phoneField as any).mandatoryError).to.equal(
                "Please provide either a phone number or email address",
            );
            expect((emailField as any).mandatoryGroup).to.equal("contact_method");
            expect((emailField as any).mandatoryError).to.equal(
                "Please provide either a phone number or email address",
            );
        });

        it("does not apply mandatoryGroup when phone is individually required", () => {
            const form = getContactFormFallback(
                {
                    capture: {
                        data: [
                            {
                                slotName: "full_name",
                                active: true,
                                type: "FULL_NAME" as const,
                                questionContentKey: "NameQuestionContent",
                                required: true,
                            },
                            {
                                slotName: "phone",
                                active: true,
                                type: "PHONE" as const,
                                questionContentKey: "PhoneQuestionContent",
                                required: true,
                            },
                            {
                                slotName: "email",
                                active: true,
                                type: "EMAIL" as const,
                                questionContentKey: "EmailQuestionContent",
                                required: false,
                            },
                        ],
                    },
                },
                {},
            );

            const contactStep = form.steps[0];
            const phoneField = contactStep.fields.find((f) => f.name === "phone");
            const emailField = contactStep.fields.find((f) => f.name === "email");

            expect(phoneField).to.exist;
            expect(emailField).to.exist;
            // Phone is individually mandatory, so no mandatoryGroup needed
            expect(phoneField!.mandatory).to.be.true;
            expect((phoneField as any).mandatoryGroup).to.be.undefined;
            expect((emailField as any).mandatoryGroup).to.be.undefined;
        });

        it("does not apply mandatoryGroup when email is individually required", () => {
            const form = getContactFormFallback(
                {
                    capture: {
                        data: [
                            {
                                slotName: "full_name",
                                active: true,
                                type: "FULL_NAME" as const,
                                questionContentKey: "NameQuestionContent",
                                required: true,
                            },
                            {
                                slotName: "phone",
                                active: true,
                                type: "PHONE" as const,
                                questionContentKey: "PhoneQuestionContent",
                                required: false,
                            },
                            {
                                slotName: "email",
                                active: true,
                                type: "EMAIL" as const,
                                questionContentKey: "EmailQuestionContent",
                                required: true,
                            },
                        ],
                    },
                },
                {},
            );

            const contactStep = form.steps[0];
            const phoneField = contactStep.fields.find((f) => f.name === "phone");
            const emailField = contactStep.fields.find((f) => f.name === "email");

            expect(phoneField).to.exist;
            expect(emailField).to.exist;
            // Email is individually mandatory, so no mandatoryGroup needed
            expect(emailField!.mandatory).to.be.true;
            expect((phoneField as any).mandatoryGroup).to.be.undefined;
            expect((emailField as any).mandatoryGroup).to.be.undefined;
        });

        it("does not apply mandatoryGroup when only phone is present (no email)", () => {
            const form = getContactFormFallback(
                {
                    capture: {
                        data: [
                            {
                                slotName: "full_name",
                                active: true,
                                type: "FULL_NAME" as const,
                                questionContentKey: "NameQuestionContent",
                                required: true,
                            },
                            {
                                slotName: "phone",
                                active: true,
                                type: "PHONE" as const,
                                questionContentKey: "PhoneQuestionContent",
                                required: false,
                            },
                        ],
                    },
                },
                {},
            );

            const contactStep = form.steps[0];
            const phoneField = contactStep.fields.find((f) => f.name === "phone");
            const emailField = contactStep.fields.find((f) => f.name === "email");

            expect(phoneField).to.exist;
            expect(emailField).to.not.exist;
            expect((phoneField as any).mandatoryGroup).to.be.undefined;
        });

        it("does not apply mandatoryGroup when only email is present (no phone)", () => {
            const form = getContactFormFallback(
                {
                    capture: {
                        data: [
                            {
                                slotName: "full_name",
                                active: true,
                                type: "FULL_NAME" as const,
                                questionContentKey: "NameQuestionContent",
                                required: true,
                            },
                            {
                                slotName: "email",
                                active: true,
                                type: "EMAIL" as const,
                                questionContentKey: "EmailQuestionContent",
                                required: false,
                            },
                        ],
                    },
                },
                {},
            );

            const contactStep = form.steps[0];
            const phoneField = contactStep.fields.find((f) => f.name === "phone");
            const emailField = contactStep.fields.find((f) => f.name === "email");

            // Only email in capture.data, no phone added to contact-only form
            expect(phoneField).to.not.exist;
            expect(emailField).to.exist;
            expect((emailField as any).mandatoryGroup).to.be.undefined;
        });
    });

    describe("COMPANY and ORGANIZATION fields", () => {
        it("renders a company field when slotName is 'company'", () => {
            const form = getContactFormFallback(
                {
                    capture: {
                        data: [
                            {
                                slotName: "full_name",
                                active: true,
                                type: "FULL_NAME" as const,
                                questionContentKey: "NameQuestionContent",
                                required: true,
                            },
                            {
                                slotName: "company",
                                active: true,
                                type: "COMPANY" as const,
                                questionContentKey: "CompanyQuestionContent",
                                required: false,
                            },
                        ],
                    },
                },
                {},
            );

            // Verify this is the contact-only form variant
            expect(form.name).to.equal("contact_us_only");
            const contactStep = form.steps[0];
            const companyField = contactStep.fields.find((f) => f.name === "company") as FormTextInput;
            expect(companyField).to.exist;
            expect(companyField.label).to.equal("Company");
            expect(companyField.placeholder).to.equal("Your company name");
            expect(companyField.maxLength).to.equal(100);
        });

        it("renders a company field when type is 'COMPANY' regardless of slotName", () => {
            const form = getContactFormFallback(
                {
                    capture: {
                        data: [
                            {
                                slotName: "full_name",
                                active: true,
                                type: "FULL_NAME" as const,
                                questionContentKey: "NameQuestionContent",
                                required: true,
                            },
                            {
                                slotName: "business_name",
                                active: true,
                                type: "COMPANY" as const,
                                questionContentKey: "CompanyQuestionContent",
                                required: true,
                            },
                        ],
                    },
                },
                {},
            );

            const contactStep = form.steps[0];
            const companyField = contactStep.fields.find((f) => f.name === "company") as FormTextInput;
            expect(companyField).to.exist;
            expect(companyField.label).to.equal("Company");
            expect(companyField.mandatory).to.be.true;
        });

        it("renders an organization field when type is 'ORGANIZATION'", () => {
            const form = getContactFormFallback(
                {
                    capture: {
                        data: [
                            {
                                slotName: "full_name",
                                active: true,
                                type: "FULL_NAME" as const,
                                questionContentKey: "NameQuestionContent",
                                required: true,
                            },
                            {
                                slotName: "org",
                                active: true,
                                type: "ORGANIZATION" as const,
                                questionContentKey: "OrgQuestionContent",
                                required: false,
                            },
                        ],
                    },
                },
                {},
            );

            // Verify this is the contact-only form variant
            expect(form.name).to.equal("contact_us_only");
            const contactStep = form.steps[0];
            const orgField = contactStep.fields.find((f) => f.name === "organization") as FormTextInput;
            expect(orgField).to.exist;
            expect(orgField.label).to.equal("Organization");
            expect(orgField.placeholder).to.equal("Your organization name");
            expect(orgField.mandatory).to.be.false;
            expect(orgField.maxLength).to.equal(100);
        });

        it("renders a required organization field when required is true", () => {
            const form = getContactFormFallback(
                {
                    capture: {
                        data: [
                            {
                                slotName: "full_name",
                                active: true,
                                type: "FULL_NAME" as const,
                                questionContentKey: "NameQuestionContent",
                                required: true,
                            },
                            {
                                slotName: "organization",
                                active: true,
                                type: "ORGANIZATION" as const,
                                questionContentKey: "OrgQuestionContent",
                                required: true,
                            },
                        ],
                    },
                },
                {},
            );

            const contactStep = form.steps[0];
            const orgField = contactStep.fields.find((f) => f.name === "organization") as FormTextInput;
            expect(orgField).to.exist;
            expect(orgField.mandatory).to.be.true;
        });

        it("defaults company to optional when required is undefined", () => {
            const form = getContactFormFallback(
                {
                    capture: {
                        data: [
                            {
                                slotName: "full_name",
                                active: true,
                                type: "FULL_NAME" as const,
                                questionContentKey: "NameQuestionContent",
                                required: true,
                            },
                            {
                                slotName: "company",
                                active: true,
                                type: "COMPANY" as const,
                                questionContentKey: "CompanyQuestionContent",
                            },
                        ],
                    },
                },
                {},
            );

            const contactStep = form.steps[0];
            const companyField = contactStep.fields.find((f) => f.name === "company") as FormTextInput;
            expect(companyField).to.exist;
            expect(companyField.mandatory).to.equal(false);
        });

        it("renders both company and organization in contact-only form", () => {
            const form = getContactFormFallback(
                {
                    capture: {
                        data: [
                            {
                                slotName: "full_name",
                                active: true,
                                type: "FULL_NAME" as const,
                                questionContentKey: "NameQuestionContent",
                                required: true,
                            },
                            {
                                slotName: "phone",
                                active: true,
                                type: "PHONE" as const,
                                questionContentKey: "PhoneQuestionContent",
                                required: true,
                            },
                            {
                                slotName: "company",
                                active: true,
                                type: "COMPANY" as const,
                                questionContentKey: "CompanyQuestionContent",
                                required: false,
                            },
                            {
                                slotName: "organization",
                                active: true,
                                type: "ORGANIZATION" as const,
                                questionContentKey: "OrgQuestionContent",
                                required: false,
                            },
                        ],
                    },
                },
                {},
            );

            expect(form.name).to.equal("contact_us_only");
            const contactStep = form.steps[0];
            const fieldNames = contactStep.fields.map((f) => f.name);

            // Both should be present
            expect(fieldNames).to.include("company");
            expect(fieldNames).to.include("organization");

            // Company and org should appear after phone but before message
            const phoneIdx = fieldNames.indexOf("phone");
            const companyIdx = fieldNames.indexOf("company");
            const orgIdx = fieldNames.indexOf("organization");
            const messageIdx = fieldNames.indexOf("message");

            expect(companyIdx).to.be.greaterThan(phoneIdx);
            expect(orgIdx).to.be.greaterThan(companyIdx);
            expect(messageIdx).to.be.greaterThan(orgIdx);
        });

        it("renders company and organization in the scheduling form", () => {
            const form = getContactFormFallback(
                {
                    capture: {
                        data: [
                            {
                                slotName: "full_name",
                                active: true,
                                type: "FULL_NAME" as const,
                                questionContentKey: "NameQuestionContent",
                                required: true,
                            },
                            {
                                slotName: "phone",
                                active: true,
                                type: "PHONE" as const,
                                questionContentKey: "PhoneQuestionContent",
                                required: true,
                            },
                            {
                                slotName: "company",
                                active: true,
                                type: "COMPANY" as const,
                                questionContentKey: "CompanyQuestionContent",
                                required: false,
                            },
                            {
                                slotName: "organization",
                                active: true,
                                type: "ORGANIZATION" as const,
                                questionContentKey: "OrgQuestionContent",
                                required: true,
                            },
                        ],
                    },
                },
                { enablePreferredTime: true },
            );

            const contactStep = form.steps.find((s) => s.name === "contact_info")!;
            expect(contactStep).to.exist;

            const companyField = contactStep.fields.find((f) => f.name === "company") as FormTextInput;
            expect(companyField).to.exist;
            expect(companyField.label).to.equal("Company");
            expect(companyField.mandatory).to.be.false;

            const orgField = contactStep.fields.find((f) => f.name === "organization") as FormTextInput;
            expect(orgField).to.exist;
            expect(orgField.label).to.equal("Organization");
            expect(orgField.mandatory).to.be.true;
        });
    });

    describe("type-based fallback matching", () => {
        it("normalizes name to 'zip' when type is 'ZIP' with non-standard slotName", () => {
            const form = getContactFormFallback(
                {
                    capture: {
                        data: [
                            {
                                slotName: "full_name",
                                active: true,
                                type: "FULL_NAME" as const,
                                questionContentKey: "NameQuestionContent",
                                required: true,
                            },
                            {
                                slotName: "zip_code",
                                active: true,
                                type: "ZIP" as const,
                                questionContentKey: "ZipQuestionContent",
                                required: true,
                            },
                        ],
                    },
                },
                { enablePreferredTime: true },
            );

            const contactStep = form.steps.find((s) => s.name === "contact_info")!;
            const zipField = contactStep.fields.find((f) => f.name === "zip") as FormTextInput;
            expect(zipField).to.exist;
            expect(zipField.format).to.equal("ZIP_CODE");
            expect(zipField.label).to.equal("Zip Code");
            expect(zipField.maxLength).to.equal(10);
        });

        it("normalizes name and label to 'address'/'Address' when type is 'ADDRESS' with non-standard slotName", () => {
            const form = getContactFormFallback(
                {
                    capture: {
                        data: [
                            {
                                slotName: "full_name",
                                active: true,
                                type: "FULL_NAME" as const,
                                questionContentKey: "NameQuestionContent",
                                required: true,
                            },
                            {
                                slotName: "street_address",
                                active: true,
                                type: "ADDRESS" as const,
                                questionContentKey: "AddressQuestionContent",
                                required: true,
                            },
                        ],
                    },
                },
                { enablePreferredTime: true },
            );

            const contactStep = form.steps.find((s) => s.name === "contact_info")!;
            const addressField = contactStep.fields.find((f) => f.name === "address") as FormTextInput;
            expect(addressField).to.exist;
            expect(addressField.label).to.equal("Address");
            expect((addressField as any).format).to.equal("ADDRESS");
            expect(addressField.maxLength).to.equal(500);
        });

        it("normalizes name to 'phone' and includes in contact-only form with non-standard slotName", () => {
            const form = getContactFormFallback(
                {
                    capture: {
                        data: [
                            {
                                slotName: "full_name",
                                active: true,
                                type: "FULL_NAME" as const,
                                questionContentKey: "NameQuestionContent",
                                required: true,
                            },
                            {
                                slotName: "phone_number",
                                active: true,
                                type: "PHONE" as const,
                                questionContentKey: "PhoneQuestionContent",
                                required: false,
                            },
                        ],
                    },
                },
                {},
            );

            const contactStep = form.steps[0];
            const phoneField = contactStep.fields.find((f) => f.name === "phone") as FormTextInput;
            expect(phoneField).to.exist;
            expect(phoneField.format).to.equal("PHONE");
            expect(phoneField.label).to.equal("Phone");
            expect(phoneField.maxLength).to.equal(15);
        });

        it("normalizes name to 'email' with non-standard slotName", () => {
            const form = getContactFormFallback(
                {
                    capture: {
                        data: [
                            {
                                slotName: "full_name",
                                active: true,
                                type: "FULL_NAME" as const,
                                questionContentKey: "NameQuestionContent",
                                required: true,
                            },
                            {
                                slotName: "email_address",
                                active: true,
                                type: "EMAIL" as const,
                                questionContentKey: "EmailQuestionContent",
                                required: false,
                            },
                        ],
                    },
                },
                {},
            );

            const contactStep = form.steps[0];
            const emailField = contactStep.fields.find((f) => f.name === "email") as FormTextInput;
            expect(emailField).to.exist;
            expect(emailField.format).to.equal("EMAIL");
            expect(emailField.label).to.equal("Email");
            expect(emailField.maxLength).to.equal(254);
        });

        it("respects MESSAGE type fallback for required flag", () => {
            const form = getContactFormFallback(
                {
                    capture: {
                        data: [
                            {
                                slotName: "full_name",
                                active: true,
                                type: "FULL_NAME" as const,
                                questionContentKey: "NameQuestionContent",
                                required: true,
                            },
                            {
                                slotName: "notes",
                                active: true,
                                type: "MESSAGE" as const,
                                questionContentKey: "MessageQuestionContent",
                                required: false,
                            },
                        ],
                    },
                },
                {},
            );

            const contactStep = form.steps[0];
            const messageField = contactStep.fields.find((f) => f.name === "message") as FormTextInput;
            expect(messageField).to.exist;
            expect(messageField.mandatory).to.be.false;
        });

        it("matches FULL_NAME type with non-standard slotName", () => {
            const form = getContactFormFallback(
                {
                    capture: {
                        data: [
                            {
                                slotName: "customer_name",
                                active: true,
                                type: "FULL_NAME" as const,
                                questionContentKey: "NameQuestionContent",
                                required: true,
                            },
                        ],
                    },
                },
                {},
            );

            const contactStep = form.steps[0];
            const nameField = contactStep.fields.find((f) => f.name === "full_name") as FormTextInput;
            expect(nameField).to.exist;
            expect(nameField.label).to.equal("Name");
            expect(nameField.placeholder).to.equal("Your full name");
            expect(nameField.mandatory).to.be.true;
        });

        it("matches FIRST_NAME and LAST_NAME types with non-standard slotNames", () => {
            const form = getContactFormFallback(
                {
                    capture: {
                        data: [
                            {
                                slotName: "given_name",
                                active: true,
                                type: "FIRST_NAME" as const,
                                questionContentKey: "FirstNameQuestionContent",
                                required: true,
                            },
                            {
                                slotName: "surname",
                                active: true,
                                type: "LAST_NAME" as const,
                                questionContentKey: "LastNameQuestionContent",
                                required: true,
                            },
                        ],
                    },
                },
                {},
            );

            const contactStep = form.steps[0];
            const firstNameField = contactStep.fields.find((f) => f.name === "first_name") as FormTextInput;
            expect(firstNameField).to.exist;
            expect(firstNameField.label).to.equal("First Name");
            expect(firstNameField.mandatory).to.be.true;

            const lastNameField = contactStep.fields.find((f) => f.name === "last_name") as FormTextInput;
            expect(lastNameField).to.exist;
            expect(lastNameField.label).to.equal("Last Name");
            expect(lastNameField.mandatory).to.be.true;
        });

        it("matches SELECTION type with non-standard slotName", () => {
            const form = getContactFormFallback(
                {
                    capture: {
                        data: [
                            {
                                slotName: "full_name",
                                active: true,
                                type: "FULL_NAME" as const,
                                questionContentKey: "NameQuestionContent",
                                required: true,
                            },
                            {
                                slotName: "service_type",
                                active: true,
                                type: "SELECTION" as const,
                                questionContentKey: "SelectionQuestionContent",
                                required: true,
                                enums: ["Plumbing", "Electrical"],
                                title: "What service do you need?",
                            },
                        ],
                    },
                },
                { enablePreferredTime: true },
            );

            const contactStep = form.steps.find((s) => s.name === "contact_info")!;
            const selectionField = contactStep.fields.find((f) => f.name === "selection") as FormChipsInput;
            expect(selectionField).to.exist;
            expect(selectionField.type).to.equal("CHIPS");
            expect(selectionField.title).to.equal("What service do you need?");
            expect(selectionField.items).to.have.length(2);
            expect(selectionField.items[0].label).to.equal("Plumbing");
            expect(selectionField.items[1].label).to.equal("Electrical");
        });
    });

    describe("'Next' button labels", () => {
        it("previews the contact info step from the service_request step", () => {
            const form = getContactFormFallback({ capture: SIMPLE_BLUEPRINT }, { enablePreferredTime: true });

            const step = form.steps.find((s) => s.name === "service_request")!;
            expect(step.nextLabel).to.equal("Next: Contact Info →");
        });

        it("previews the preferred date step from contact_info when every service requires a date", () => {
            const form = getContactFormFallback(
                {
                    capture: {
                        data: SIMPLE_BLUEPRINT.data,
                        serviceOptions: [
                            { id: "schedule-now", label: "Schedule Now", requiresDate: true },
                            { id: "schedule-service", label: "Schedule Service", requiresDate: true },
                        ],
                    },
                },
                { enablePreferredTime: true },
            );

            const step = form.steps.find((s) => s.name === "contact_info")!;
            expect(step.nextLabel).to.equal("Next: Preferred Date →");
        });

        it("previews the review step from contact_info when no service requires a date", () => {
            const form = getContactFormFallback(
                {
                    capture: {
                        data: SIMPLE_BLUEPRINT.data,
                        serviceOptions: [
                            { id: "schedule_maintenance", label: "Schedule Maintenance", requiresDate: false },
                            { id: "contact_us", label: "Contact Us", requiresDate: false },
                        ],
                    },
                },
                { enablePreferredTime: true },
            );

            const step = form.steps.find((s) => s.name === "contact_info")!;
            expect(step.nextLabel).to.equal("Next: Review →");
        });

        it("falls back to the default 'Next' label from contact_info when it depends on the selected service", () => {
            // DEFAULT_SERVICE_CHIP_ITEMS mixes services that do and don't require a date,
            // so whether preferred_time shows next depends on the visitor's selection.
            const form = getContactFormFallback({ capture: SIMPLE_BLUEPRINT }, { enablePreferredTime: true });

            const step = form.steps.find((s) => s.name === "contact_info")!;
            expect(step.nextLabel).to.be.undefined;
        });

        it("previews the review step from the preferred_time step", () => {
            const form = getContactFormFallback({ capture: SIMPLE_BLUEPRINT }, { enablePreferredTime: true });

            const step = form.steps.find((s) => s.name === "preferred_time")!;
            expect(step.nextLabel).to.equal("Review request");
        });

        it("falls back to the default 'Next' label from contact_info when a service area check will be inserted", () => {
            // When serviceArea.zipCodes is configured, an out_of_service_area step gets
            // inserted after contact_info, so we can't guarantee which step is actually
            // next (depends on whether the visitor's zip is in the service area).
            const form = getContactFormFallback(
                { capture: BLUEPRINT_WITH_SERVICE_AREA_ZIP_CODES, enablePreferredTime: true },
                {},
            );

            const step = form.steps.find((s) => s.name === "contact_info")!;
            expect(step.nextLabel).to.be.undefined;
        });
    });
});
