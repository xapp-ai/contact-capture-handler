/*! Copyright (c) 2022, XAPP AI */
import * as chai from "chai";
import * as sinon from "sinon";
import * as sinonChai from "sinon-chai";

chai.use(sinonChai);
const expect = chai.expect;

import {
    Context,
    CrmResponse,
    CrmService,
    CrmServiceAvailability,
    DateTimeRange,
    ErrorEvent,
    ErrorService,
    IntentRequest,
    KnowledgeBaseResult,
    SessionEndedRequest,
} from "stentor-models";
import { IntentRequestBuilder, SessionEndedRequestBuilder } from "stentor-request";
import { ResponseBuilder } from "stentor-response";
import { ContextBuilder } from "stentor-context";

import { ContactCaptureHandler } from "../handler";
import {
    CONTACT_CAPTURE_ABANDONED,
    CONTACT_CAPTURE_CURRENT_DATA,
    CONTACT_CAPTURE_LIST,
    CONTACT_CAPTURE_SENT,
    CONTACT_CAPTURE_SLOTS,
    TRUSTED_FORM_CERT_URL_SLOT,
    TRUSTED_FORM_PING_URL_SLOT,
} from "../constants";
import { DetailParams, Place, PlacesService, SearchParams } from "../services";

import {
    props,
    propsWithAnyInputQuestion,
    propsWithCustomForm,
    propsWithNoCapture,
    propsWithNoCaptureAndContent,
    propsWithStandardData,
} from "./assets";

class MockCRM implements CrmService {
    public update?(): Promise<CrmResponse> {
        throw new Error("Method not implemented.");
    }
    public async getAvailability(range: DateTimeRange): Promise<CrmServiceAvailability> {
        // throw new Error("Method not implemented.");
        return {
            range,
            unavailabilities: [],
        };
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    public getJobType(): Promise<any> {
        throw new Error("Method not implemented.");
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars
    public async send(_lead?: any, _extras?: any): Promise<CrmResponse> {
        return {
            status: "Success",
        };
    }
}

class MockPlacesService implements PlacesService {
    public async search(params: SearchParams): Promise<Place[]> {
        // eslint-disable-next-line no-console
        console.log(`MockPlacesService.search(${JSON.stringify(params)})`);
        return [{ place_id: "place_id" }];
    }
    public async getDetails(params: DetailParams): Promise<Place> {
        // eslint-disable-next-line no-console
        console.log(`MockPlacesService.getDetails(${JSON.stringify(params)})`);
        return { place_id: "place_id", formatted_phone_number: "111-123-3333" };
    }
}

class MockErrorService implements ErrorService {
    error(error: Error): ErrorEvent {
        throw error;
    }
}

describe(`${ContactCaptureHandler.name}`, () => {
    let cc: ContactCaptureHandler;
    let response: ResponseBuilder;
    let request: IntentRequest;
    let context: Context;
    // Services
    let crmService: CrmService;
    let placesService: PlacesService;

    it(`returns an instance of itself`, () => {
        expect(new ContactCaptureHandler(props)).to.be.instanceOf(ContactCaptureHandler);
    });
    describe(`#${ContactCaptureHandler.prototype.canHandleRequest.name}()`, () => {
        beforeEach(() => {
            request = new IntentRequestBuilder()
                .withSlots({})
                .withIntentId(props.intentId)
                .updateDevice({
                    canSpeak: false,
                })
                .build();

            context = new ContextBuilder().withResponse(response).withSessionData({ id: "foo", data: {} }).build();
        });
        it("returns as expected", () => {
            const handler = new ContactCaptureHandler(propsWithNoCapture);
            const handled = handler.canHandleRequest(request, context);
            expect(handled).to.be.true;
        });
        describe("for a knowledge base request", () => {
            it("returns as expected", () => {
                request = new IntentRequestBuilder()
                    .withSlots({})
                    .withIntentId("KnowledgeAnswer")
                    .updateDevice({
                        canSpeak: false,
                    })
                    .build();
                const handler = new ContactCaptureHandler(propsWithNoCapture);
                const handled = handler.canHandleRequest(request, context);
                expect(handled).to.be.false;
            });
        });
        describe("with captureLeads set to true", () => {
            it("returns as expected", () => {
                const handler = new ContactCaptureHandler(props);
                const handled = handler.canHandleRequest(request, context);
                expect(handled).to.be.true;
            });
            describe("for a knowledge base request", () => {
                it("returns as expected", () => {
                    request = new IntentRequestBuilder()
                        .withSlots({})
                        .withIntentId("KnowledgeAnswer")
                        .updateDevice({
                            canSpeak: false,
                        })
                        .build();
                    const handler = new ContactCaptureHandler(props);
                    const handled = handler.canHandleRequest(request, context);
                    expect(handled).to.be.true;
                });
            });
        });
    });
    describe(`#${ContactCaptureHandler.sendLead.name}()`, () => {
        const sandbox = sinon.createSandbox();

        afterEach(() => {
            sandbox.restore();
        });
        describe("for a request with tracking", () => {
            it("adds it to the extras", () => {
                const request = new IntentRequestBuilder()
                    .withAttributes({
                        rwg_token: "123",
                        merchant_id: "456",
                    })
                    .build();

                const crmService = new MockCRM();
                sandbox.spy(crmService, "send");

                ContactCaptureHandler.sendLead({}, {}, { data: [] }, [], crmService, request, new MockErrorService());

                expect(crmService.send).to.have.been.calledOnce;
                expect(crmService.send).to.have.been.calledWith(
                    {
                        fields: [],
                        transcript: [],
                        refId: undefined,
                        jobTypeId: undefined,
                        availabilityClassId: undefined,
                        userId: "userId",
                        sessionId: "sessionId",
                        source: "stentor",
                    },
                    {
                        rwg_token: "123",
                        merchant_id: "456",
                    },
                );
            });

            it("adds UTM parameters to the extras", () => {
                const request = new IntentRequestBuilder()
                    .withAttributes({
                        utm_source: "google",
                        utm_medium: "cpc",
                        utm_campaign: "spring_sale",
                        utm_term: "running shoes",
                        utm_content: "ad_variant_a",
                    })
                    .build();

                const crmService = new MockCRM();
                sandbox.spy(crmService, "send");

                ContactCaptureHandler.sendLead({}, {}, { data: [] }, [], crmService, request, new MockErrorService());

                expect(crmService.send).to.have.been.calledOnce;
                expect(crmService.send).to.have.been.calledWith(
                    {
                        fields: [],
                        transcript: [],
                        refId: undefined,
                        jobTypeId: undefined,
                        availabilityClassId: undefined,
                        userId: "userId",
                        sessionId: "sessionId",
                        source: "stentor",
                    },
                    {
                        utm_source: "google",
                        utm_medium: "cpc",
                        utm_campaign: "spring_sale",
                        utm_term: "running shoes",
                        utm_content: "ad_variant_a",
                    },
                );
            });

            it("adds platform-specific click IDs to the extras", () => {
                const request = new IntentRequestBuilder()
                    .withAttributes({
                        gclid: "google_click_123",
                        fbclid: "facebook_click_456",
                        msclkid: "microsoft_click_789",
                    })
                    .build();

                const crmService = new MockCRM();
                sandbox.spy(crmService, "send");

                ContactCaptureHandler.sendLead({}, {}, { data: [] }, [], crmService, request, new MockErrorService());

                expect(crmService.send).to.have.been.calledOnce;
                expect(crmService.send).to.have.been.calledWith(
                    {
                        fields: [],
                        transcript: [],
                        refId: undefined,
                        jobTypeId: undefined,
                        availabilityClassId: undefined,
                        userId: "userId",
                        sessionId: "sessionId",
                        source: "stentor",
                    },
                    {
                        gclid: "google_click_123",
                        fbclid: "facebook_click_456",
                        msclkid: "microsoft_click_789",
                    },
                );
            });

            it("adds the visitor's GA4 ids to the extras so the GA4 integration can attribute the lead", () => {
                const request = new IntentRequestBuilder()
                    .withAttributes({
                        gaClientId: "1234567890.1700000000",
                        gaSessionIds: { ABC123XYZ: "1700000000" },
                    })
                    .build();

                const crmService = new MockCRM();
                sandbox.spy(crmService, "send");

                ContactCaptureHandler.sendLead({}, {}, { data: [] }, [], crmService, request, new MockErrorService());

                expect(crmService.send).to.have.been.calledOnce;
                expect(crmService.send).to.have.been.calledWith(
                    {
                        fields: [],
                        transcript: [],
                        refId: undefined,
                        jobTypeId: undefined,
                        availabilityClassId: undefined,
                        userId: "userId",
                        sessionId: "sessionId",
                        source: "stentor",
                    },
                    {
                        gaClientId: "1234567890.1700000000",
                        gaSessionIds: { ABC123XYZ: "1700000000" },
                    },
                );
            });

            it("adds the referrer to the extras so a lead records where the visitor came from", () => {
                const request = new IntentRequestBuilder()
                    .withAttributes({ referrer: "https://www.google.com/" })
                    .build();

                const crmService = new MockCRM();
                sandbox.spy(crmService, "send");

                ContactCaptureHandler.sendLead({}, {}, { data: [] }, [], crmService, request, new MockErrorService());

                expect((crmService.send as sinon.SinonSpy).firstCall.args[1]).to.deep.equal({
                    referrer: "https://www.google.com/",
                });
            });

            it("drops a referrer that is not a string", () => {
                const request = new IntentRequestBuilder().withAttributes({ referrer: { href: "x" } }).build();

                const crmService = new MockCRM();
                sandbox.spy(crmService, "send");

                ContactCaptureHandler.sendLead({}, {}, { data: [] }, [], crmService, request, new MockErrorService());

                expect((crmService.send as sinon.SinonSpy).firstCall.args[1]).to.deep.equal({});
            });

            it("passes the GA4 opt-out flag through so the lead is not sent to GA4", () => {
                const request = new IntentRequestBuilder().withAttributes({ ga4OptOut: true }).build();

                const crmService = new MockCRM();
                sandbox.spy(crmService, "send");

                ContactCaptureHandler.sendLead({}, {}, { data: [] }, [], crmService, request, new MockErrorService());

                expect((crmService.send as sinon.SinonSpy).firstCall.args[1]).to.deep.equal({ ga4OptOut: true });
            });

            it("marks a booking-page test submission with xaTest so the lead is saved as a test", () => {
                const request = new IntentRequestBuilder().withAttributes({ xaTest: true }).build();

                const crmService = new MockCRM();
                sandbox.spy(crmService, "send");

                ContactCaptureHandler.sendLead({}, {}, { data: [] }, [], crmService, request, new MockErrorService());

                expect((crmService.send as sinon.SinonSpy).firstCall.args[1]).to.deep.equal({ xaTest: true });
            });

            it("accepts the xaTest flag as the string true", () => {
                const request = new IntentRequestBuilder().withAttributes({ xaTest: "true" }).build();

                const crmService = new MockCRM();
                sandbox.spy(crmService, "send");

                ContactCaptureHandler.sendLead({}, {}, { data: [] }, [], crmService, request, new MockErrorService());

                expect((crmService.send as sinon.SinonSpy).firstCall.args[1]).to.deep.equal({ xaTest: true });
            });

            it("adds no xaTest when the flag is anything but true", () => {
                for (const xaTest of [false, "false", 1, "1", "yes", { value: true }]) {
                    const request = new IntentRequestBuilder().withAttributes({ xaTest, other: "x" }).build();

                    const crmService = new MockCRM();
                    sandbox.spy(crmService, "send");

                    ContactCaptureHandler.sendLead(
                        {},
                        {},
                        { data: [] },
                        [],
                        crmService,
                        request,
                        new MockErrorService(),
                    );

                    expect((crmService.send as sinon.SinonSpy).firstCall.args[1]).to.deep.equal({});
                    sandbox.restore();
                }
            });

            it("adds no xaTest when the request has no flag", () => {
                const request = new IntentRequestBuilder()
                    .withAttributes({ currentUrl: "https://book.xapp.ai/?key=k" })
                    .build();

                const crmService = new MockCRM();
                sandbox.spy(crmService, "send");

                ContactCaptureHandler.sendLead({}, {}, { data: [] }, [], crmService, request, new MockErrorService());

                expect((crmService.send as sinon.SinonSpy).firstCall.args[1]).to.not.have.property("xaTest");
            });

            it("drops GA4 session ids that are not a map of strings", () => {
                const request = new IntentRequestBuilder()
                    .withAttributes({ gaSessionIds: "1700000000", gaClientId: 42 })
                    .build();

                const crmService = new MockCRM();
                sandbox.spy(crmService, "send");

                ContactCaptureHandler.sendLead({}, {}, { data: [] }, [], crmService, request, new MockErrorService());

                expect((crmService.send as sinon.SinonSpy).firstCall.args[1]).to.deep.equal({});
            });

            it("adds custom tracking parameters (track_*) to the extras", () => {
                const request = new IntentRequestBuilder()
                    .withAttributes({
                        track_landing_page: "homepage",
                        track_referrer: "blog_post",
                        track_campaign_id: "12345",
                    })
                    .build();

                const crmService = new MockCRM();
                sandbox.spy(crmService, "send");

                ContactCaptureHandler.sendLead({}, {}, { data: [] }, [], crmService, request, new MockErrorService());

                expect(crmService.send).to.have.been.calledOnce;
                expect(crmService.send).to.have.been.calledWith(
                    {
                        fields: [],
                        transcript: [],
                        refId: undefined,
                        jobTypeId: undefined,
                        availabilityClassId: undefined,
                        userId: "userId",
                        sessionId: "sessionId",
                        source: "stentor",
                    },
                    {
                        track_landing_page: "homepage",
                        track_referrer: "blog_post",
                        track_campaign_id: "12345",
                    },
                );
            });

            it("adds all tracking parameters together to the extras", () => {
                const request = new IntentRequestBuilder()
                    .withAttributes({
                        rwg_token: "123",
                        merchant_id: "456",
                        environment: "production",
                        utm_source: "facebook",
                        utm_medium: "social",
                        utm_campaign: "summer_sale",
                        utm_term: "discount",
                        utm_content: "carousel_ad",
                        gclid: "google_123",
                        fbclid: "facebook_456",
                        msclkid: "microsoft_789",
                        track_landing_page: "pricing",
                        track_variant: "b",
                    })
                    .build();

                const crmService = new MockCRM();
                sandbox.spy(crmService, "send");

                ContactCaptureHandler.sendLead({}, {}, { data: [] }, [], crmService, request, new MockErrorService());

                expect(crmService.send).to.have.been.calledOnce;
                expect(crmService.send).to.have.been.calledWith(
                    {
                        fields: [],
                        transcript: [],
                        refId: undefined,
                        jobTypeId: undefined,
                        availabilityClassId: undefined,
                        userId: "userId",
                        sessionId: "sessionId",
                        source: "stentor",
                    },
                    {
                        rwg_token: "123",
                        merchant_id: "456",
                        environment: "production",
                        utm_source: "facebook",
                        utm_medium: "social",
                        utm_campaign: "summer_sale",
                        utm_term: "discount",
                        utm_content: "carousel_ad",
                        gclid: "google_123",
                        fbclid: "facebook_456",
                        msclkid: "microsoft_789",
                        track_landing_page: "pricing",
                        track_variant: "b",
                    },
                );
            });

            it("only adds tracking parameters that exist in attributes", () => {
                const request = new IntentRequestBuilder()
                    .withAttributes({
                        utm_source: "google",
                        gclid: "google_click_123",
                    })
                    .build();

                const crmService = new MockCRM();
                const sendSpy = sandbox.spy(crmService, "send");

                ContactCaptureHandler.sendLead({}, {}, { data: [] }, [], crmService, request, new MockErrorService());

                expect(sendSpy).to.have.been.calledOnce;
                const extras = sendSpy.getCall(0).args[1];

                expect(extras).to.deep.equal({
                    utm_source: "google",
                    gclid: "google_click_123",
                });

                // Verify other UTM parameters are not included
                expect(extras).to.not.have.property("utm_medium");
                expect(extras).to.not.have.property("utm_campaign");
                expect(extras).to.not.have.property("utm_term");
                expect(extras).to.not.have.property("utm_content");
                expect(extras).to.not.have.property("fbclid");
                expect(extras).to.not.have.property("msclkid");
                expect(extras).to.not.have.property("gbraid");
                expect(extras).to.not.have.property("wbraid");
            });

            it("adds the iOS Google click IDs gbraid and wbraid to the extras", () => {
                const request = new IntentRequestBuilder()
                    .withAttributes({
                        gbraid: "google_ios_web_to_app",
                        wbraid: "google_ios_app_to_web",
                    })
                    .build();

                const crmService = new MockCRM();
                const sendSpy = sandbox.spy(crmService, "send");

                ContactCaptureHandler.sendLead({}, {}, { data: [] }, [], crmService, request, new MockErrorService());

                expect(sendSpy).to.have.been.calledOnce;
                expect(sendSpy.getCall(0).args[1]).to.deep.equal({
                    gbraid: "google_ios_web_to_app",
                    wbraid: "google_ios_app_to_web",
                });
            });

            it("does not add empty gbraid or wbraid values", () => {
                const request = new IntentRequestBuilder()
                    .withAttributes({
                        gclid: "google_click_123",
                        gbraid: "",
                        wbraid: "",
                    })
                    .build();

                const crmService = new MockCRM();
                const sendSpy = sandbox.spy(crmService, "send");

                ContactCaptureHandler.sendLead({}, {}, { data: [] }, [], crmService, request, new MockErrorService());

                expect(sendSpy.getCall(0).args[1]).to.deep.equal({
                    gclid: "google_click_123",
                });
            });
        });
        describe("for a request with TrustedForm slots", () => {
            it("adds TrustedForm cert and ping URLs to extras", () => {
                const request = new IntentRequestBuilder().build();

                const crmService = new MockCRM();
                const sendSpy = sandbox.spy(crmService, "send");

                const slots = {
                    [TRUSTED_FORM_CERT_URL_SLOT]: {
                        name: TRUSTED_FORM_CERT_URL_SLOT,
                        value: "https://cert.trustedform.com/abc123",
                    },
                    [TRUSTED_FORM_PING_URL_SLOT]: {
                        name: TRUSTED_FORM_PING_URL_SLOT,
                        value: "https://ping.trustedform.com/abc123",
                    },
                };

                ContactCaptureHandler.sendLead(
                    slots,
                    {},
                    { data: [] },
                    [],
                    crmService,
                    request,
                    new MockErrorService(),
                );

                expect(sendSpy).to.have.been.calledOnce;
                const extras = sendSpy.getCall(0).args[1];

                expect(extras).to.have.property(TRUSTED_FORM_CERT_URL_SLOT, "https://cert.trustedform.com/abc123");
                expect(extras).to.have.property(TRUSTED_FORM_PING_URL_SLOT, "https://ping.trustedform.com/abc123");
            });

            it("preserves the xx-prefixed key names in extras", () => {
                const request = new IntentRequestBuilder().build();

                const crmService = new MockCRM();
                const sendSpy = sandbox.spy(crmService, "send");

                const slots = {
                    [TRUSTED_FORM_CERT_URL_SLOT]: {
                        name: TRUSTED_FORM_CERT_URL_SLOT,
                        value: "https://cert.trustedform.com/abc123",
                    },
                };

                ContactCaptureHandler.sendLead(
                    slots,
                    {},
                    { data: [] },
                    [],
                    crmService,
                    request,
                    new MockErrorService(),
                );

                const extras = sendSpy.getCall(0).args[1];
                expect(Object.keys(extras)).to.include("xxTrustedFormCertUrl");
                expect(Object.keys(extras)).to.not.include("trustedFormCertUrl");
            });

            it("only adds TrustedForm URLs that are present in slots", () => {
                const request = new IntentRequestBuilder().build();

                const crmService = new MockCRM();
                const sendSpy = sandbox.spy(crmService, "send");

                const slots = {
                    [TRUSTED_FORM_CERT_URL_SLOT]: {
                        name: TRUSTED_FORM_CERT_URL_SLOT,
                        value: "https://cert.trustedform.com/abc123",
                    },
                };

                ContactCaptureHandler.sendLead(
                    slots,
                    {},
                    { data: [] },
                    [],
                    crmService,
                    request,
                    new MockErrorService(),
                );

                expect(sendSpy).to.have.been.calledOnce;
                const extras = sendSpy.getCall(0).args[1];

                expect(extras).to.have.property(TRUSTED_FORM_CERT_URL_SLOT, "https://cert.trustedform.com/abc123");
                expect(extras).to.not.have.property(TRUSTED_FORM_PING_URL_SLOT);
            });

            it("does not add TrustedForm URLs when slots are absent", () => {
                const request = new IntentRequestBuilder().build();

                const crmService = new MockCRM();
                const sendSpy = sandbox.spy(crmService, "send");

                ContactCaptureHandler.sendLead({}, {}, { data: [] }, [], crmService, request, new MockErrorService());

                expect(sendSpy).to.have.been.calledOnce;
                const extras = sendSpy.getCall(0).args[1];

                expect(extras).to.not.have.property(TRUSTED_FORM_CERT_URL_SLOT);
                expect(extras).to.not.have.property(TRUSTED_FORM_PING_URL_SLOT);
            });

            it("does not add TrustedForm URLs when slot value is an empty string", () => {
                const request = new IntentRequestBuilder().build();

                const crmService = new MockCRM();
                const sendSpy = sandbox.spy(crmService, "send");

                const slots = {
                    [TRUSTED_FORM_CERT_URL_SLOT]: {
                        name: TRUSTED_FORM_CERT_URL_SLOT,
                        value: "",
                    },
                    [TRUSTED_FORM_PING_URL_SLOT]: {
                        name: TRUSTED_FORM_PING_URL_SLOT,
                        value: "",
                    },
                };

                ContactCaptureHandler.sendLead(
                    slots,
                    {},
                    { data: [] },
                    [],
                    crmService,
                    request,
                    new MockErrorService(),
                );

                expect(sendSpy).to.have.been.calledOnce;
                const extras = sendSpy.getCall(0).args[1];

                expect(extras).to.not.have.property(TRUSTED_FORM_CERT_URL_SLOT);
                expect(extras).to.not.have.property(TRUSTED_FORM_PING_URL_SLOT);
            });
        });
    });
    describe(`#${ContactCaptureHandler.prototype.handleRequest.name}()`, () => {
        describe("with captureLead set to true", () => {
            describe("for a initial request", () => {
                const sandbox = sinon.createSandbox();
                beforeEach(() => {
                    response = new ResponseBuilder({
                        device: {
                            audioSupported: false,
                            channel: "test",
                            canPlayAudio: false,
                            canPlayVideo: false,
                            canSpeak: false,
                            canThrowCard: false,
                            canTransferCall: false,
                            hasScreen: true,
                            hasWebBrowser: true,
                            videoSupported: false,
                        },
                    });
                    sandbox.spy(response, "respond");

                    request = new IntentRequestBuilder()
                        .withSlots({})
                        .withIntentId(props.intentId)
                        .updateDevice({
                            canSpeak: false,
                        })
                        .build();

                    context = new ContextBuilder()
                        .withResponse(response)
                        .withSessionData({ id: "foo", data: {} })
                        .build();
                });
                afterEach(() => {
                    sandbox.restore();
                });
                it("returns the initial response", async () => {
                    cc = new ContactCaptureHandler(props);

                    await cc.handleRequest(request, context);

                    expect(response.respond).to.have.been.calledOnce;
                    expect(response.respond).to.have.been.calledWithMatch({
                        name: "First Name",
                        // This is the start
                        tag: "ContactCaptureStart",
                        outputSpeech: {
                            // It concatenates the ContactCaptureStart & FirstNameQuestionContent question
                            ssml: "<speak>Why hello!\n\nWhat is your name?</speak>",
                            displayText: "Why hello!\n\nWhat is your name?",
                        },
                        reprompt: {
                            ssml: "<speak>May I have your name?</speak>",
                            displayText: "May I have your name?",
                        },
                    });

                    // verity necessary context is created
                    const sessionStore = context.storage.sessionStore?.data;
                    const slots = sessionStore ? sessionStore[CONTACT_CAPTURE_SLOTS] : undefined;
                    expect(slots).to.deep.equal({});
                    const leadSent = sessionStore ? sessionStore[CONTACT_CAPTURE_SENT] : undefined;
                    expect(leadSent).to.be.undefined;
                    const previousType = sessionStore ? sessionStore[CONTACT_CAPTURE_CURRENT_DATA] : undefined;
                    expect(previousType).to.equal("FIRST_NAME");
                    const list = sessionStore ? sessionStore[CONTACT_CAPTURE_LIST] : undefined;
                    // the length is the number of TRUE fields we are trying to capture
                    expect(list.data).to.have.length(5);
                    expect(list.lastModifiedMs).to.be.a("number");
                });
            });
            describe("for a request without the necessary content", () => {
                const sandbox = sinon.createSandbox();
                beforeEach(() => {
                    response = new ResponseBuilder({
                        device: {
                            audioSupported: false,
                            channel: "test",
                            canPlayAudio: false,
                            canPlayVideo: false,
                            canSpeak: false,
                            canThrowCard: false,
                            canTransferCall: false,
                            hasScreen: true,
                            hasWebBrowser: true,
                            videoSupported: false,
                        },
                    });
                    sandbox.spy(response, "respond");

                    request = new IntentRequestBuilder()
                        .withSlots({
                            first_name: {
                                value: "Michael",
                                name: "first_name",
                            },
                        })
                        .withIntentId(props.intentId)
                        .updateDevice({
                            canSpeak: false,
                        })
                        .build();

                    context = new ContextBuilder()
                        .withResponse(response)
                        .withSessionData({
                            id: "foo",
                            data: {
                                ContactCaptureCurrentData: "FIRST_NAME",
                                ContactCaptureSlots: {},
                                ContactCaptureList: {
                                    data: [
                                        {
                                            type: "FIRST_NAME",
                                            enums: undefined,
                                            questionContentKey: "FirstNameQuestionContent",
                                            slotName: "first_name",
                                        },
                                        {
                                            type: "LAST_NAME",
                                            enums: undefined,
                                            questionContentKey: "LastNameQuestionContent",
                                            slotName: "last_name",
                                        },
                                    ],
                                },
                            },
                        })
                        .build();
                });
                afterEach(() => {
                    sandbox.restore();
                });
                it("returns default response", async () => {
                    cc = new ContactCaptureHandler(props);

                    await cc.handleRequest(request, context);

                    expect(response.respond).to.have.been.calledOnce;

                    // get the first argument of the first call
                    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
                    // @ts-ignore
                    const responseArgs = response.respond.getCall(0).args[0];
                    expect(responseArgs).to.exist;
                    expect(responseArgs).to.deep.equal({
                        outputSpeech: {
                            ssml: "<speak>What is your last name?</speak>",
                            displayText: "What is your last name?",
                        },
                        reprompt: {
                            ssml: "<speak>May I have your last name?</speak>",
                            displayText: "May I have your last name?",
                        },
                        context: {
                            active: [
                                {
                                    name: "expecting_name",
                                    parameters: null,
                                    timeToLive: {
                                        timeToLiveInSeconds: 2000,
                                        turnsToLive: 1,
                                    },
                                },
                            ],
                        },
                        name: "Last Name",
                        tag: "LastNameQuestionContent",
                    });

                    const sessionStore = context.storage.sessionStore?.data;
                    const slots = sessionStore ? sessionStore[CONTACT_CAPTURE_SLOTS] : undefined;
                    expect(slots).to.deep.equal({
                        first_name: {
                            name: "first_name",
                            value: "Michael",
                        },
                        full_name: {
                            name: "full_name",
                            value: "Michael",
                        },
                    });
                    const leadSent = sessionStore ? sessionStore[CONTACT_CAPTURE_SENT] : undefined;
                    expect(leadSent).to.be.undefined;
                    const previousType = sessionStore ? sessionStore[CONTACT_CAPTURE_CURRENT_DATA] : undefined;
                    expect(previousType).to.equal("LAST_NAME");
                });
                describe("with default responses turned off", () => {
                    const sandbox = sinon.createSandbox();
                    beforeEach(() => {
                        response = new ResponseBuilder({
                            device: {
                                audioSupported: false,
                                channel: "test",
                                canPlayAudio: false,
                                canPlayVideo: false,
                                canSpeak: false,
                                canThrowCard: false,
                                canTransferCall: false,
                                hasScreen: true,
                                hasWebBrowser: true,
                                videoSupported: false,
                            },
                        });
                        sandbox.spy(response, "respond");

                        request = new IntentRequestBuilder()
                            .withSlots({
                                first_name: {
                                    value: "Michael",
                                    name: "first_name",
                                },
                            })
                            .withIntentId(props.intentId)
                            .updateDevice({
                                canSpeak: false,
                            })
                            .build();

                        context = new ContextBuilder()
                            .withResponse(response)
                            .withSessionData({
                                id: "foo",
                                data: {
                                    ContactCaptureCurrentData: "FIRST_NAME",
                                    ContactCaptureSlots: {},
                                    ContactCaptureList: {
                                        data: [
                                            {
                                                type: "FIRST_NAME",
                                                enums: undefined,
                                                questionContentKey: "FirstNameQuestionContent",
                                                slotName: "first_name",
                                            },
                                            {
                                                type: "LAST_NAME",
                                                enums: undefined,
                                                questionContentKey: "LastNameQuestionContent",
                                                slotName: "last_name",
                                            },
                                        ],
                                    },
                                },
                            })
                            .build();

                        process.env.DISABLE_DEFAULT_RESPONSES = "true";
                    });
                    afterEach(() => {
                        process.env.DISABLE_DEFAULT_RESPONSES = undefined;
                        sandbox.restore();
                    });
                    it("returns the error response", async () => {
                        cc = new ContactCaptureHandler(props);

                        await cc.handleRequest(request, context);

                        expect(response.respond).to.have.been.calledOnce;
                        expect(response.respond).to.have.been.calledWith({
                            outputSpeech: {
                                displayText:
                                    "ERROR: I am not configured correctly. Missing content for tag LastNameQuestionContent",
                                ssml: "<speak>ERROR: I am not configured correctly. Missing content for tag LastNameQuestionContent</speak>",
                            },
                            tag: "ERROR",
                        });

                        const sessionStore = context.storage.sessionStore?.data;
                        const slots = sessionStore ? sessionStore[CONTACT_CAPTURE_SLOTS] : undefined;
                        expect(slots).to.deep.equal({
                            first_name: {
                                name: "first_name",
                                value: "Michael",
                            },
                            full_name: {
                                name: "full_name",
                                value: "Michael",
                            },
                        });
                        const leadSent = sessionStore ? sessionStore[CONTACT_CAPTURE_SENT] : undefined;
                        expect(leadSent).to.be.undefined;
                        const previousType = sessionStore ? sessionStore[CONTACT_CAPTURE_CURRENT_DATA] : undefined;
                        expect(previousType).to.equal("LAST_NAME");
                    });
                });
            });
            describe("for a request that takes any customer response", () => {
                describe("and we have the provided slot", () => {
                    const sandbox = sinon.createSandbox();
                    beforeEach(() => {
                        response = new ResponseBuilder({
                            device: {
                                audioSupported: false,
                                channel: "test",
                                canPlayAudio: false,
                                canPlayVideo: false,
                                canSpeak: false,
                                canThrowCard: false,
                                canTransferCall: false,
                                hasScreen: true,
                                hasWebBrowser: true,
                                videoSupported: false,
                            },
                        });
                        sandbox.spy(response, "respond");

                        request = new IntentRequestBuilder()
                            .withSlots({
                                organization: {
                                    name: "organization",
                                    value: "XAPP AI",
                                },
                            })
                            .withIntentId(propsWithAnyInputQuestion.intentId)
                            .updateDevice({
                                canSpeak: false,
                            })
                            .build();

                        context = new ContextBuilder()
                            .withResponse(response)
                            .withSessionData({
                                id: "foo",
                                data: {
                                    ContactCaptureCurrentData: "ORGANIZATION",
                                    ContactCaptureSlots: {},
                                    ContactCaptureList: {
                                        data: [
                                            {
                                                type: "FIRST_NAME",
                                                enums: undefined,
                                                questionContentKey: "FirstNameQuestionContent",
                                                slotName: "first_name",
                                            },
                                            {
                                                type: "ORGANIZATION",
                                                enums: undefined,
                                                questionContentKey: "OrganizationQuestionContent",
                                                slotName: "organization",
                                            },
                                        ],
                                    },
                                },
                            })
                            .build();
                    });
                    afterEach(() => {
                        sandbox.restore();
                    });
                    it("sets the slot as the value", async () => {
                        cc = new ContactCaptureHandler(propsWithAnyInputQuestion);

                        await cc.handleRequest(request, context);

                        // verity necessary context is created
                        const sessionStore = context.storage.sessionStore?.data;
                        const slots = sessionStore ? sessionStore[CONTACT_CAPTURE_SLOTS] : undefined;
                        expect(slots).to.deep.equal({
                            organization: {
                                name: "organization",
                                value: "XAPP AI",
                            },
                        });
                        const leadSent = sessionStore ? sessionStore[CONTACT_CAPTURE_SENT] : undefined;
                        expect(leadSent).to.be.undefined;
                        const previousType = sessionStore ? sessionStore[CONTACT_CAPTURE_CURRENT_DATA] : undefined;
                        expect(previousType).to.equal("FIRST_NAME");
                        const list = sessionStore ? sessionStore[CONTACT_CAPTURE_LIST] : undefined;
                        // the length is the number of TRUE fields we are trying to capture
                        expect(list.data).to.have.length(2);

                        const orgData = list.data[1];
                        expect(orgData.collectedValue).to.equal("XAPP AI");
                    });
                });
                describe("and we don't have the provided slot", () => {
                    const sandbox = sinon.createSandbox();
                    beforeEach(() => {
                        response = new ResponseBuilder({
                            device: {
                                audioSupported: false,
                                channel: "test",
                                canPlayAudio: false,
                                canPlayVideo: false,
                                canSpeak: false,
                                canThrowCard: false,
                                canTransferCall: false,
                                hasScreen: true,
                                hasWebBrowser: true,
                                videoSupported: false,
                            },
                        });
                        sandbox.spy(response, "respond");

                        request = new IntentRequestBuilder()
                            .withSlots({})
                            .withIntentId("OCSearch")
                            .withRawQuery("i work at XAPP AI")
                            .build();

                        context = new ContextBuilder()
                            .withResponse(response)
                            .withSessionData({
                                id: "foo",
                                data: {
                                    ContactCaptureCurrentData: "ORGANIZATION",
                                    ContactCaptureSlots: {},
                                    ContactCaptureList: {
                                        data: [
                                            {
                                                type: "FIRST_NAME",
                                                enums: undefined,
                                                questionContentKey: "FirstNameQuestionContent",
                                                slotName: "first_name",
                                            },
                                            {
                                                type: "ORGANIZATION",
                                                enums: undefined,
                                                questionContentKey: "OrganizationQuestionContent",
                                                slotName: "organization",
                                                acceptAnyInput: true,
                                            },
                                            {
                                                type: "MESSAGE",
                                                enums: undefined,
                                                questionContentKey: "MessageQuestionContent",
                                                slotName: "message",
                                                acceptAnyInput: true,
                                            },
                                        ],
                                    },
                                },
                            })
                            .build();
                    });
                    afterEach(() => {
                        sandbox.restore();
                    });
                    it("sets the slot as the value", async () => {
                        cc = new ContactCaptureHandler(propsWithAnyInputQuestion);

                        await cc.handleRequest(request, context);

                        // verity necessary context is created
                        const sessionStore = context.storage.sessionStore?.data;
                        const slots = sessionStore ? sessionStore[CONTACT_CAPTURE_SLOTS] : undefined;
                        expect(slots).to.deep.equal({});
                        const leadSent = sessionStore ? sessionStore[CONTACT_CAPTURE_SENT] : undefined;
                        expect(leadSent).to.be.undefined;
                        const previousType = sessionStore ? sessionStore[CONTACT_CAPTURE_CURRENT_DATA] : undefined;
                        expect(previousType).to.equal("FIRST_NAME");
                        const list = sessionStore ? sessionStore[CONTACT_CAPTURE_LIST] : undefined;
                        // the length is the number of TRUE fields we are trying to capture
                        expect(list.data).to.have.length(3);

                        const orgData = list.data[1];
                        expect(orgData.collectedValue).to.equal("i work at XAPP AI");

                        const messageData = list.data[2];
                        expect(messageData.collectedValue).to.be.undefined;
                    });
                });
            });
            describe("with a knowledgebase request", () => {
                const sandbox = sinon.createSandbox();
                beforeEach(() => {
                    response = new ResponseBuilder({
                        device: {
                            audioSupported: false,
                            channel: "test",
                            canPlayAudio: false,
                            canPlayVideo: false,
                            canSpeak: false,
                            canThrowCard: false,
                            canTransferCall: false,
                            hasScreen: true,
                            hasWebBrowser: true,
                            videoSupported: false,
                        },
                    });
                    sandbox.spy(response, "respond");

                    const kbResult: KnowledgeBaseResult = {
                        faqs: [
                            {
                                question: "What is your favorite color?",
                                document: "Blue!",
                            },
                        ],
                    };

                    request = new IntentRequestBuilder()
                        .withSlots({})
                        .withIntentId("OCSearch")
                        .withRawQuery("what is your favorite color?")
                        .withKnowledgeBaseResult(kbResult)
                        .build();

                    context = new ContextBuilder()
                        .withResponse(response)
                        .withSessionData({
                            id: "foo",
                            data: {
                                ["knowledge_base_result"]: kbResult,
                                ContactCaptureCurrentData: "ORGANIZATION",
                                ContactCaptureSlots: {},
                                ContactCaptureList: {
                                    data: [
                                        {
                                            type: "FIRST_NAME",
                                            enums: undefined,
                                            questionContentKey: "FirstNameQuestionContent",
                                            slotName: "first_name",
                                        },
                                        {
                                            type: "ORGANIZATION",
                                            enums: undefined,
                                            questionContentKey: "OrganizationQuestionContent",
                                            slotName: "organization",
                                            collectedValue: "XAPP AI",
                                        },
                                    ],
                                },
                            },
                        })
                        .build();
                });
                afterEach(() => {
                    sandbox.restore();
                });
                it("returns the initial response with the aside", async () => {
                    cc = new ContactCaptureHandler(props);

                    await cc.handleRequest(request, context);

                    expect(response.respond).to.have.been.calledTwice;
                    // first call is getting the FAQ response
                    expect(response.respond).to.have.been.calledWith({
                        name: "FAQ",
                        tag: "KB_TOP_FAQ",
                        outputSpeech: {
                            ssml: "<speak>Blue!</speak>",
                            displayText: "Blue!",
                        },
                        conditions: "!!session('TOP_FAQ')",
                    });
                    // second call is when we concatenate it
                    expect(response.respond).to.have.been.calledWith({
                        name: "First Name",
                        tag: "FirstNameQuestionContent",
                        outputSpeech: {
                            // It concatenates the FAQ and the first name question
                            ssml: "<speak>Blue!\n\nMay I have your name?</speak>",
                            displayText: "Blue!\n\nMay I have your name?",
                        },
                        reprompt: {
                            ssml: "<speak>May I have your name?</speak>",
                            displayText: "May I have your name?",
                        },
                        displays: undefined,
                    });

                    // verity necessary context is created
                    const sessionStore = context.storage.sessionStore?.data;
                    const slots = sessionStore ? sessionStore[CONTACT_CAPTURE_SLOTS] : undefined;
                    expect(slots).to.deep.equal({});
                    const leadSent = sessionStore ? sessionStore[CONTACT_CAPTURE_SENT] : undefined;
                    expect(leadSent).to.be.undefined;
                    const previousType = sessionStore ? sessionStore[CONTACT_CAPTURE_CURRENT_DATA] : undefined;
                    expect(previousType).to.equal("FIRST_NAME");
                    const list = sessionStore ? sessionStore[CONTACT_CAPTURE_LIST] : undefined;
                    // the length is the number of TRUE fields we are trying to capture
                    expect(list.data).to.have.length(2);
                });
                describe("that uses the default response", () => {
                    beforeEach(() => {
                        response = new ResponseBuilder({
                            device: {
                                audioSupported: false,
                                channel: "test",
                                canPlayAudio: false,
                                canPlayVideo: false,
                                canSpeak: false,
                                canThrowCard: false,
                                canTransferCall: false,
                                hasScreen: true,
                                hasWebBrowser: true,
                                videoSupported: false,
                            },
                        });
                        sandbox.spy(response, "respond");

                        const kbResult: KnowledgeBaseResult = {
                            faqs: [],
                            generated: [
                                {
                                    title: "Answer",
                                    generated: "This is the answer.  Anything else I can help with?",
                                    document: "This is the answer.  Anything else I can help with?",
                                    type: "retrieval-augmented-generation",
                                    hasAnswer: true,
                                },
                            ],
                        };

                        request = new IntentRequestBuilder()
                            .withSlots({})
                            .withIntentId("OCSearch")
                            .withRawQuery("what is your favorite color?")
                            .withKnowledgeBaseResult(kbResult)
                            .build();

                        context = new ContextBuilder()
                            .withResponse(response)
                            .withSessionData({
                                id: "foo",
                                data: {
                                    ["knowledge_base_result"]: kbResult,
                                    ContactCaptureCurrentData: "ORGANIZATION",
                                    ContactCaptureSlots: {},
                                    ContactCaptureList: {
                                        data: [
                                            {
                                                type: "FIRST_NAME",
                                                enums: undefined,
                                                questionContentKey: "FirstNameQuestionContent",
                                                slotName: "first_name",
                                            },
                                            {
                                                type: "ORGANIZATION",
                                                enums: undefined,
                                                questionContentKey: "OrganizationQuestionContent",
                                                slotName: "organization",
                                                collectedValue: "XAPP AI",
                                            },
                                        ],
                                    },
                                },
                            })
                            .build();
                    });
                    it("returns the initial response with the aside", async () => {
                        cc = new ContactCaptureHandler(props);

                        await cc.handleRequest(request, context);

                        expect(response.respond).to.have.been.calledTwice;
                        // first call is getting the FAQ response
                        // it is later cleaned up and is concatenated with the contact info request
                        expect(response.respond).to.have.been.calledWith({
                            outputSpeech: {
                                displayText: "This is the answer.",
                                ssml: "<speak>This is the answer.</speak>",
                                suggestions: [],
                            },
                            reprompt: { displayText: "", ssml: "<speak></speak>" },
                            displays: [],
                            tag: "KB_RAG",
                        });
                        // second call is when we concatenate it
                        expect(response.respond).to.have.been.calledWith({
                            name: "First Name",
                            tag: "FirstNameQuestionContent",
                            outputSpeech: {
                                // It concatenates the FAQ and the first name question
                                ssml: "<speak>This is the answer.\n\nMay I have your name?</speak>",
                                displayText: "This is the answer.\n\nMay I have your name?",
                                suggestions: [],
                            },
                            reprompt: {
                                ssml: "<speak>May I have your name?</speak>",
                                displayText: "May I have your name?",
                            },
                            displays: [],
                        });

                        // verity necessary context is created
                        const sessionStore = context.storage.sessionStore?.data;
                        const slots = sessionStore ? sessionStore[CONTACT_CAPTURE_SLOTS] : undefined;
                        expect(slots).to.deep.equal({});
                        const leadSent = sessionStore ? sessionStore[CONTACT_CAPTURE_SENT] : undefined;
                        expect(leadSent).to.be.undefined;
                        const previousType = sessionStore ? sessionStore[CONTACT_CAPTURE_CURRENT_DATA] : undefined;
                        expect(previousType).to.equal("FIRST_NAME");
                        const list = sessionStore ? sessionStore[CONTACT_CAPTURE_LIST] : undefined;
                        // the length is the number of TRUE fields we are trying to capture
                        expect(list.data).to.have.length(2);
                    });
                });
            });
            describe("when request completes the data required", () => {
                const sandbox = sinon.createSandbox();

                beforeEach(() => {
                    response = new ResponseBuilder({
                        device: {
                            audioSupported: false,
                            channel: "test",
                            canPlayAudio: false,
                            canPlayVideo: false,
                            canSpeak: false,
                            canThrowCard: false,
                            canTransferCall: false,
                            hasScreen: true,
                            hasWebBrowser: true,
                            videoSupported: false,
                        },
                    });
                    sandbox.spy(response, "respond");

                    request = new IntentRequestBuilder()
                        .withSlots({
                            first_name: {
                                value: "Michael",
                                name: "first_name",
                            },
                            last_name: {
                                value: "Myers",
                                name: "last_name",
                            },
                            phone_number: {
                                name: "phone_number",
                                value: "123-456-7777",
                            },
                        })
                        .withIntentId(props.intentId)
                        .updateDevice({
                            canSpeak: false,
                        })
                        .build();

                    context = new ContextBuilder()
                        .withResponse(response)
                        .withSessionData({
                            id: "foo",
                            data: {
                                ContactCaptureCurrentData: "FIRST_NAME",
                                ContactCaptureSlots: {},
                                ContactCaptureList: {
                                    data: [
                                        {
                                            type: "FIRST_NAME",
                                            enums: undefined,
                                            questionContentKey: "FirstNameQuestionContent",
                                            slotName: "first_name",
                                        },
                                        {
                                            type: "LAST_NAME",
                                            enums: undefined,
                                            questionContentKey: "LastNameQuestionContent",
                                            slotName: "last_name",
                                        },
                                        {
                                            type: "PHONE",
                                            enums: undefined,
                                            questionContentKey: "PhoneQuestionContent",
                                            slotName: "phone_number",
                                        },
                                    ],
                                },
                            },
                        })
                        .build();

                    crmService = new MockCRM();

                    sandbox.spy(crmService, "send");

                    context.services.crmService = crmService;
                });
                afterEach(() => {
                    sandbox.restore();
                });
                it("calls the CRMService.send function", async () => {
                    cc = new ContactCaptureHandler(props);
                    cc.data.crmFlags = { foo: 3 };

                    await cc.handleRequest(request, context);
                    expect(crmService.send).to.have.been.calledOnce;
                    expect(crmService.send).to.have.been.calledWith(
                        {
                            fields: [
                                { name: "FIRST_NAME", value: "Michael" },
                                { name: "LAST_NAME", value: "Myers" },
                                { name: "PHONE", value: "123-456-7777" },
                                { name: "PHONE_NUMBER", value: "123-456-7777" },
                                { name: "FULL_NAME", value: "Michael Myers" },
                            ],
                            transcript: [],
                            refId: undefined,
                            jobTypeId: undefined,
                            availabilityClassId: undefined,
                            userId: "userId",
                            sessionId: "sessionId",
                            source: "stentor",
                        },
                        {
                            source: "unknown",
                            currentUrl: undefined,
                            externalId: "sessionId",
                            crmFlags: { foo: 3 },
                            isAbandoned: false,
                        },
                    );

                    const sessionStore = context.storage.sessionStore?.data;
                    const leadSent = sessionStore ? sessionStore[CONTACT_CAPTURE_SENT] : undefined;
                    expect(leadSent).to.be.true;
                });
            });
            describe("after a lead has been sent", () => {
                const sandbox = sinon.createSandbox();
                let crmService: CrmService;
                beforeEach(() => {
                    response = new ResponseBuilder({
                        device: {
                            audioSupported: false,
                            channel: "test",
                            canPlayAudio: false,
                            canPlayVideo: false,
                            canSpeak: false,
                            canThrowCard: false,
                            canTransferCall: false,
                            hasScreen: true,
                            hasWebBrowser: true,
                            videoSupported: false,
                        },
                    });
                    sandbox.spy(response, "respond");

                    request = new IntentRequestBuilder()
                        .withSlots({
                            first_name: {
                                value: "Michael",
                                name: "first_name",
                            },
                            last_name: {
                                value: "Myers",
                                name: "last_name",
                            },
                            phone_number: {
                                name: "phone_number",
                                value: "123-456-7777",
                            },
                        })
                        .withIntentId("Thanks")
                        .updateDevice({
                            canSpeak: false,
                        })
                        .build();

                    context = new ContextBuilder()
                        .withResponse(response)
                        .withSessionData({
                            id: "foo",
                            data: {
                                ContactCaptureCurrentData: "FIRST_NAME",
                                ContactCaptureLeadSent: true,
                                ContactCaptureSlots: {},
                                ContactCaptureList: {
                                    data: [
                                        {
                                            type: "FIRST_NAME",
                                            enums: undefined,
                                            questionContentKey: "FirstNameQuestionContent",
                                            slotName: "first_name",
                                        },
                                        {
                                            type: "LAST_NAME",
                                            enums: undefined,
                                            questionContentKey: "LastNameQuestionContent",
                                            slotName: "last_name",
                                        },
                                        {
                                            type: "PHONE",
                                            enums: undefined,
                                            questionContentKey: "PhoneQuestionContent",
                                            slotName: "phone_number",
                                        },
                                    ],
                                },
                            },
                        })
                        .build();

                    crmService = new MockCRM();

                    sandbox.spy(crmService, "send");

                    context.services.crmService = crmService;
                });
                afterEach(() => {
                    sandbox.restore();
                });
                it("communicates we have all the info we need", async () => {
                    cc = new ContactCaptureHandler(props);
                    await cc.handleRequest(request, context);
                    expect(crmService.send).to.have.not.been.called;

                    expect(response.respond).to.have.been.calledOnce;
                    expect(response.respond).to.have.been.calledWith({
                        outputSpeech: { ssml: "<speak>No Problem</speak>", displayText: "No problem" },
                        name: "No Problem",
                    });
                });
            });
        });
        describe("with captureLead set to false", () => {
            const sandbox = sinon.createSandbox();
            beforeEach(() => {
                response = new ResponseBuilder({
                    device: {
                        audioSupported: false,
                        channel: "test",
                        canPlayAudio: false,
                        canPlayVideo: false,
                        canSpeak: false,
                        canThrowCard: false,
                        canTransferCall: false,
                        hasScreen: true,
                        hasWebBrowser: true,
                        videoSupported: false,
                    },
                });
                sandbox.spy(response, "respond");

                request = new IntentRequestBuilder()
                    .withSlots({})
                    .withIntentId(props.intentId)
                    .updateDevice({
                        canSpeak: false,
                    })
                    .build();

                context = new ContextBuilder().withResponse(response).withSessionData({ id: "foo", data: {} }).build();

                placesService = new MockPlacesService();
                sandbox.spy(placesService, "getDetails");
            });
            afterEach(() => {
                sandbox.restore();
            });
            describe("with content available", () => {
                /** User has set content with appropriate tag */
                it("returns as expected", async () => {
                    const handler = new ContactCaptureHandler(propsWithNoCaptureAndContent);

                    await handler.handleRequest(request, context);

                    expect(response.respond).to.have.been.calledOnce;
                    expect(response.respond).to.have.been.calledWith({
                        outputSpeech: { displayText: "Please call us ASAP!", ssml: "<speak></speak>" },
                        name: "No Capture",
                        tag: "ContactCaptureNoCaptureStart",
                    });
                });
            });
            describe("with places and placesservice", () => {
                it("returns as expected", async () => {
                    const props = { ...propsWithNoCapture };

                    if (props.data) {
                        props.data.places = [{ placeId: "place_id" }];
                        props.data.placeService = placesService;
                    }

                    const handler = new ContactCaptureHandler(props);

                    await handler.handleRequest(request, context);

                    expect(placesService.getDetails).to.have.been.calledOnce;

                    expect(response.respond).to.have.been.calledOnce;
                    expect(response.respond).to.have.been.calledWith({
                        outputSpeech: {
                            displayText:
                                "We can help with that, it is best to give us a call at 111-123-3333 to continue the conversation.",
                            ssml: "<speak></speak>",
                        },
                        name: "No Capture with Number",
                        tag: "ContactCaptureNoCaptureStart",
                    });
                });
            });
            describe("without places", () => {
                it("returns as expected", async () => {
                    const props = { ...propsWithNoCapture };

                    if (props.data) {
                        delete props.data.places;
                        props.data.placeService = placesService;
                    }

                    const handler = new ContactCaptureHandler(props);

                    await handler.handleRequest(request, context);

                    expect(placesService.getDetails).to.have.been.not.been.called;

                    expect(response.respond).to.have.been.calledOnce;
                    expect(response.respond).to.have.been.calledWith({
                        name: "No Capture",
                        tag: "ContactCaptureNoCaptureStart",
                        outputSpeech: {
                            displayText: "We can help with that, please contact us to continue the conversation.",
                            ssml: "<speak></speak>",
                        },
                        displays: [],
                    });
                });
            });
            describe("with a Knowledgebase request", () => {
                it("returns as expected", async () => {
                    const handler = new ContactCaptureHandler(propsWithNoCaptureAndContent);

                    const kbResult: KnowledgeBaseResult = {
                        faqs: [
                            {
                                question: "What is your favorite color?",
                                document: "Blue!",
                            },
                        ],
                    };

                    request = new IntentRequestBuilder()
                        .withSlots({})
                        .withIntentId("OCSearch")
                        .withRawQuery("what is your favorite color?")
                        .withKnowledgeBaseResult(kbResult)
                        .build();

                    context = new ContextBuilder()
                        .withResponse(response)
                        .withSessionData({
                            id: "foo",
                            data: {
                                ["knowledge_base_result"]: kbResult,
                                ContactCaptureCurrentData: "ORGANIZATION",
                                ContactCaptureSlots: {},
                                ContactCaptureList: {
                                    data: [
                                        {
                                            type: "FIRST_NAME",
                                            enums: undefined,
                                            questionContentKey: "FirstNameQuestionContent",
                                            slotName: "first_name",
                                        },
                                        {
                                            type: "ORGANIZATION",
                                            enums: undefined,
                                            questionContentKey: "OrganizationQuestionContent",
                                            slotName: "organization",
                                            collectedValue: "XAPP AI",
                                        },
                                    ],
                                },
                            },
                        })
                        .build();

                    await handler.handleRequest(request, context);

                    expect(response.respond).to.have.been.calledTwice;
                    expect(response.respond).to.have.been.calledWith({
                        name: "No Capture",
                        tag: "ContactCaptureNoCaptureStart",
                        outputSpeech: {
                            ssml: "<speak>Blue!</speak>",
                            displayText: "Blue!\n\nPlease call us ASAP!",
                        },
                        reprompt: undefined,
                        displays: undefined,
                    });
                });
            });
        });
        describe("for a form request", () => {
            const sandbox = sinon.createSandbox();
            beforeEach(() => {
                response = new ResponseBuilder({
                    device: {
                        audioSupported: false,
                        channel: "test",
                        canPlayAudio: false,
                        canPlayVideo: false,
                        canSpeak: false,
                        canThrowCard: false,
                        canTransferCall: false,
                        hasScreen: true,
                        hasWebBrowser: true,
                        videoSupported: false,
                    },
                });
                sandbox.spy(response, "respond");

                request = new IntentRequestBuilder()
                    .withSlots({})
                    .withIntentId(props.intentId)
                    .updateDevice({
                        canSpeak: false,
                    })
                    .build();

                request.channel = "form-widget";

                context = new ContextBuilder().withResponse(response).withSessionData({ id: "foo", data: {} }).build();

                const crmService = new MockCRM();
                sandbox.spy(crmService, "send");
                context.services.crmService = crmService;

                placesService = new MockPlacesService();
                sandbox.spy(placesService, "getDetails");
            });
            afterEach(() => {
                sandbox.restore();
            });
            describe("with enableScheduling set to true", () => {
                it("returns the custom form", async () => {
                    const handler = new ContactCaptureHandler(propsWithCustomForm);

                    await handler.handleRequest(request, context);

                    expect(response.respond).to.have.been.calledOnce;

                    // pull off the first call
                    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
                    // @ts-ignore
                    const args = response.respond.getCall(0).args[0];

                    expect(args.tag).to.equal("FORM");
                    expect(args.displays).to.have.length(1);
                    expect(args.displays[0].type).to.equal("FORM");
                    expect(args.displays[0].name).to.equal("main");
                    expect(args.displays[0].header).to.have.length(2);
                    expect(args.displays[0].steps).to.have.length(2);
                });
            });
            describe("with enableScheduling set to false", () => {
                it("returns the default form", async () => {
                    const handler = new ContactCaptureHandler({
                        ...propsWithCustomForm,
                        data: {
                            ...propsWithCustomForm.data,
                            enableFormScheduling: false,
                            capture: {
                                data: [],
                            },
                        },
                    });

                    await handler.handleRequest(request, context);

                    expect(response.respond).to.have.been.calledOnce;

                    // pull off the first call
                    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
                    // @ts-ignore
                    const args = response.respond.getCall(0).args[0];

                    expect(args.tag).to.equal("FORM");
                    expect(args.displays).to.have.length(1);
                    expect(args.displays[0].type).to.equal("FORM");
                    expect(args.displays[0].name).to.equal("contact_us_only");

                    // first step is contact info
                    const fields = args.displays[0].steps[0].fields;

                    expect(fields).to.have.length(4);
                    const name = fields[0];
                    expect(name.type).to.equal("TEXT");
                    expect(name.mandatory).to.be.true;

                    const phone = fields[1];
                    expect(phone.format).to.equal("PHONE");
                    expect(phone.mandatoryGroup).to.equal("contact_method");
                    expect(phone.mandatoryError).to.equal("Please provide either a phone number or email address");

                    const email = fields[2];
                    expect(email.format).to.equal("EMAIL");
                    expect(email.mandatoryGroup).to.equal("contact_method");
                    expect(email.mandatoryError).to.equal("Please provide either a phone number or email address");

                    const message = fields[3];
                    expect(message.type).to.equal("TEXT");
                    expect(message.multiline).to.be.true;
                });
                describe("with lead data list already", () => {
                    it("returns the correct form", async () => {
                        const handler = new ContactCaptureHandler({
                            ...propsWithCustomForm,
                            data: {
                                ...propsWithCustomForm.data,
                                enableFormScheduling: false,
                                capture: {
                                    data: [
                                        {
                                            slotName: "email",
                                            active: true,
                                            type: "EMAIL",
                                            required: true,
                                            questionContentKey: "EmailQuestionContent",
                                        },
                                    ],
                                },
                            },
                        });

                        await handler.handleRequest(request, context);

                        expect(response.respond).to.have.been.calledOnce;

                        // pull off the first call
                        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
                        // @ts-ignore
                        const args = response.respond.getCall(0).args[0];

                        expect(args.tag).to.equal("FORM");
                        expect(args.displays).to.have.length(1);
                        expect(args.displays[0].type).to.equal("FORM");
                        expect(args.displays[0].name).to.equal("contact_us_only");

                        // first step is contact info
                        const fields = args.displays[0].steps[0].fields;

                        expect(fields).to.have.length(3);
                        const name = fields[0];
                        expect(name.type).to.equal("TEXT");
                        expect(name.mandatory).to.be.true;

                        const email = fields[1];
                        expect(email.format).to.equal("EMAIL");
                        expect(email.mandatory).to.be.true;

                        const message = fields[2];
                        expect(message.type).to.equal("TEXT");
                        expect(message.multiline).to.be.true;
                    });
                });
                describe("with lead data list already in the session store", () => {
                    it("returns the preferred time form", async () => {
                        // testing a real example here that happened
                        const requestActual: IntentRequest = {
                            platform: "stentor-platform",
                            type: "INTENT_REQUEST",
                            intentId: "LeadGeneration",
                            channel: "form-widget",
                            sessionId: "stentor-form-session-c7-a0dc-be059339ae99",
                            userId: "373ef93a-620d9ab0df56",
                            isNewSession: true,
                            attributes: {
                                environment: "production",
                                origin: "rwg",
                                rwg_token:
                                    "AJKvS9X5g9ljTvfooGv36kwEPIIH_mrNc_DrfYKsCWi90barrQLEZ5W3X6fECqYNiSqUDxyS2tI5A==",
                            },
                            slots: {},
                        };

                        const contextActual: Context = new ContextBuilder()
                            .withResponse(response)
                            .withSessionData({
                                data: {
                                    ContactCaptureBusyDays: {
                                        range: {},
                                        unavailabilities: [],
                                    },
                                    ContactCaptureList: {
                                        data: [
                                            {
                                                questionContentKey: "FirstNameQuestionContent",
                                                slotName: "first_name",
                                                type: "FIRST_NAME",
                                            },
                                            {
                                                questionContentKey: "LastNameQuestionContent",
                                                slotName: "last_name",
                                                type: "LAST_NAME",
                                            },
                                            {
                                                questionContentKey: "PhoneQuestionContent",
                                                slotName: "phone",
                                                type: "PHONE",
                                            },
                                            {
                                                questionContentKey: "AddressQuestionContent",
                                                slotName: "address",
                                                type: "ADDRESS",
                                            },
                                        ],
                                        lastModifiedMs: 1732097435181,
                                    },
                                    ContactCaptureSlots: {},
                                    current_handler: "LeadGeneration",
                                    new_user: true,
                                    previous_handler: "LeadGeneration",
                                    slots: {},
                                    unknownInputs: 0,
                                },
                                id: "stentor-form-session-c7-a0dc-be059339ae99",
                                transcript: [
                                    {
                                        createdTime: "2024-11-20T10:10:35.153Z",
                                        from: {
                                            id: "373ef93a-620d9ab0df56",
                                        },
                                        message: "Request LeadGeneration",
                                        to: [
                                            {
                                                id: "bot",
                                            },
                                        ],
                                    },
                                ],
                            })
                            .build();

                        const handler = new ContactCaptureHandler({
                            ...propsWithStandardData,
                            data: {
                                ...propsWithStandardData.data,
                                enableFormScheduling: false,
                                enablePreferredTime: true,
                                captureLead: true,
                                capture: {
                                    data: [],
                                },
                            },
                        });

                        await handler.handleRequest(requestActual, contextActual);

                        expect(response.respond).to.have.been.calledOnce;

                        // pull off the first call
                        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
                        // @ts-ignore
                        const args = response.respond.getCall(0).args[0];

                        expect(args.tag).to.equal("FORM");
                        expect(args.displays).to.have.length(1);
                        expect(args.displays[0].type).to.equal("FORM");
                        expect(args.displays[0].name).to.equal("booking_preferred_time");
                    });
                });
            });
        });
    });
});

describe(`${ContactCaptureHandler.name} when the visitor closes the form`, () => {
    const sandbox = sinon.createSandbox();
    let closeRequest: SessionEndedRequest;
    let closeContext: Context;

    beforeEach(() => {
        closeRequest = new SessionEndedRequestBuilder().build();
        closeContext = new ContextBuilder()
            .withResponse(new ResponseBuilder({ device: closeRequest.device }))
            .withSessionData({
                id: "foo",
                data: { [CONTACT_CAPTURE_SLOTS]: { first_name: { name: "first_name", value: "Bob" } } },
            })
            .build();
    });
    afterEach(() => {
        sandbox.restore();
    });

    it("alerts the CRM service's alerter with the partial lead", async () => {
        const alerter = sandbox.stub();
        closeContext.services.crmService = Object.assign(new MockCRM(), { alerter });

        await new ContactCaptureHandler(props).handleRequest(closeRequest, closeContext);

        expect(alerter).to.have.been.calledOnce;
        expect(alerter.getCall(0).args[0]).to.be.a("string").and.to.include("Bob");
        expect(closeContext.session.get(CONTACT_CAPTURE_ABANDONED)).to.be.true;
    });
    it("marks the lead abandoned when the CRM service has no alerter", async () => {
        closeContext.services.crmService = new MockCRM();

        await new ContactCaptureHandler(props).handleRequest(closeRequest, closeContext);

        expect(closeContext.session.get(CONTACT_CAPTURE_ABANDONED)).to.be.true;
    });
    it("does not alert when nothing was captured yet", async () => {
        const alerter = sandbox.stub();
        closeContext = new ContextBuilder()
            .withResponse(new ResponseBuilder({ device: closeRequest.device }))
            .withSessionData({ id: "foo", data: { [CONTACT_CAPTURE_SLOTS]: {} } })
            .build();
        closeContext.services.crmService = Object.assign(new MockCRM(), { alerter });

        await new ContactCaptureHandler(props).handleRequest(closeRequest, closeContext);

        expect(alerter).not.to.have.been.called;
        expect(closeContext.session.get(CONTACT_CAPTURE_ABANDONED)).to.be.true;
    });
});
