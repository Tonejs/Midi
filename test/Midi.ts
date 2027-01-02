import { expect } from "chai";
import { existsSync, readFileSync } from "fs";
import { createServer, Server } from "http";
import { resolve } from "path";

import { Midi } from "../src/Midi.js";

context("Midi", () => {

	describe("empty constructor", () => {

		it("has the correct number of tracks", () => {
			const midi = new Midi();
			expect(midi.tracks.length).to.equal(0);
		});

		it("can get/set name", () => {
			const midi = new Midi();
			expect(midi.name).to.equal("");

			midi.name = "test";
			expect(midi.name).to.equal("test");
		});

		it("can add a track", () => {
			const midi = new Midi();
			expect(midi.tracks).to.have.length(0);

			const track = midi.addTrack();
			expect(midi.tracks).to.have.length(1);

			expect(track.notes).to.have.length(0);

			// add note to the empty track
			track.addNote({
				midi: 44,
				time: 0
			});
			expect(track.notes).to.have.length(1);
		});
	});

	describe("from a file", () => {

		it("has a duration", () => {
			const midi = new Midi(readFileSync(resolve(import.meta.dirname, "./midi/debussy/childrens_corner_1.mid")));
			expect(midi.duration).to.be.closeTo(143, 0.5);
		});

		it("has a duration in ticks", () => {
			const midi = new Midi(readFileSync(resolve(import.meta.dirname, "./midi/debussy/childrens_corner_1.mid")));
			expect(midi.durationTicks).to.equal(144240);
		});
	});

	describe("from a url", () => {

		let server: Server | null = null;
		const midiRoot = resolve(import.meta.dirname, "./midi");
		before(done => {
			server = createServer((req, res) => {
				const filePath = resolve(midiRoot, `.${req.url || "/"}`);
				if (existsSync(filePath)) {
					res.writeHead(200, { "Content-Type": "audio/midi" });
					res.end(readFileSync(filePath));
				} else {
					res.writeHead(404);
					res.end();
				}
			});
			server.listen(9999, () => done());
		});

		after(done => {
			server.close(() => done());
		});

		it("can use static fromUrl method", async () => {
			const url = "http://localhost:9999/bach/bach_847.mid";
			const midi = await Midi.fromUrl(url);
			expect(midi.name).to.include("Das wohltemperierte Klavier I - Praeludium und Fuge 2 in c-Moll BWV 847");
		});

		it("throws an error when theres no file", async () => {
			const url = "http://localhost:9999/bach/nope.mid";
			let threwError = false;
			try {
				await Midi.fromUrl(url);
			} catch (e) {
				threwError = true;
			}
			expect(threwError).to.be.true;

		});
	});

	context("clone", () => {

		it("can clone a midi file", () => {
			const midi = new Midi(readFileSync(resolve(import.meta.dirname, "./midi/bach/bach_846.mid")));
			const clone = midi.clone();
			expect(midi.toJSON()).to.deep.equal(clone.toJSON());
		});

		it("changes to the clone dont change the original", () => {
			const original = new Midi(readFileSync(resolve(import.meta.dirname, "./midi/bach/bach_846.mid")));
			const clone = original.clone();
			// change the clone
			clone.tracks[0].notes[0].ticks = 111;
			// shouldnt affect the original
			expect(original.tracks[0].notes[0].ticks).to.not.equal(111);
		});
	});

	context("roundtrip", () => {

		it("can encode and decode header keySignatures", () => {
			const original = new Midi();
			original.fromJSON({
				header: {
					name: "test",
					tempos: [
					],
					timeSignatures: [
					],
					meta: [

					],
					ppq: 480,
					keySignatures: [
						{
							key: "C",
							scale: "major",
							ticks: 0,
						},
						{
							key: "Cb",
							scale: "major",
							ticks: 1,
						},
						{
							key: "C#",
							scale: "major",
							ticks: 2,
						},
						{
							key: "Ab",
							scale: "minor",
							ticks: 3,
						},
						{
							key: "C",
							scale: "minor",
							ticks: 4,
						},
						{
							key: "D#",
							scale: "minor",
							ticks: 5,
						},
						{
							key: "A#",
							scale: "minor",
							ticks: 6,
						},
					],
				},
				tracks: [],
			});

			const copy = new Midi(original.toArray());

			expect(original.toJSON()).to.deep.equal(copy.toJSON());
		});
	});
});
