/*! Copyright (c) 2026, XAPP AI */
import { expect } from "chai";
import { createServer, IncomingMessage, Server, ServerResponse } from "node:http";
import { AddressInfo } from "node:net";

import { GooglePlacesService } from "../GooglePlacesService";

// Pins the HTTP path the Node runtime underneath us has to keep: GooglePlacesService
// calls the global fetch() (undici + llhttp) through stentor-service-fetch. These run
// against a local server, so a Node upgrade that changes request building, response
// parsing or status handling fails here rather than in a consumer.
describe(`${GooglePlacesService.name} over HTTP`, () => {
    let server: Server;
    let requests: URL[];
    let respond: (req: IncomingMessage, res: ServerResponse) => void;
    let service: GooglePlacesService;

    before(async () => {
        server = createServer((req, res) => {
            requests.push(new URL(req.url || "/", "http://localhost"));
            respond(req, res);
        });
        await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    });

    after(async () => {
        await new Promise<void>((resolve) => server.close(() => resolve()));
    });

    beforeEach(() => {
        requests = [];
        const { port } = server.address() as AddressInfo;
        service = new GooglePlacesService("test-key");
        (service as unknown as { baseUrl: string }).baseUrl = `http://127.0.0.1:${port}/maps/api/place`;
    });

    function json(status: number, body: unknown): (req: IncomingMessage, res: ServerResponse) => void {
        return (_req, res) => {
            res.writeHead(status, { "Content-Type": "application/json" });
            res.end(JSON.stringify(body));
        };
    }

    it("search() sends the query and key and returns the results", async () => {
        respond = json(200, { results: [{ place_id: "p1", name: "Joe's Plumbing & Heating" }], status: "OK" });

        const results = await service.search({ query: "plumbers in Fairfax, VA" });

        expect(results).to.deep.equal([{ place_id: "p1", name: "Joe's Plumbing & Heating" }]);
        expect(requests).to.have.length(1);
        expect(requests[0].pathname).to.equal("/maps/api/place/textsearch/json");
        expect(requests[0].searchParams.get("query")).to.equal("plumbers in Fairfax, VA");
        expect(requests[0].searchParams.get("key")).to.equal("test-key");
    });

    it("getDetails() sends the place id and fields and returns the result", async () => {
        respond = json(200, { result: { place_id: "p1", formatted_address: "1 Main St" }, status: "OK" });

        const place = await service.getDetails({ place_id: "p1", fields: ["formatted_address", "name"] });

        expect(place).to.deep.equal({ place_id: "p1", formatted_address: "1 Main St" });
        expect(requests[0].pathname).to.equal("/maps/api/place/details/json");
        expect(requests[0].searchParams.get("place_id")).to.equal("p1");
        expect(requests[0].searchParams.get("fields")).to.equal("formatted_address,name");
    });

    it("decodes a chunked UTF-8 response", async () => {
        respond = (_req, res) => {
            res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
            res.write('{"results":[{"name":"Caf');
            res.end('é Señor"}]}');
        };

        const results = await service.search({ query: "café" });

        expect(results).to.deep.equal([{ name: "Café Señor" }]);
        expect(requests[0].searchParams.get("query")).to.equal("café");
    });

    it("throws on a non-2xx status", async () => {
        respond = json(500, { error_message: "boom" });
        const error = console.error;
        console.error = (): void => undefined;
        try {
            await service.search({ query: "x" });
            expect.fail("search() should have thrown");
        } catch (e) {
            expect((e as Error).message).to.equal("HTTP error! Status: 500");
        } finally {
            console.error = error;
        }
    });
});
