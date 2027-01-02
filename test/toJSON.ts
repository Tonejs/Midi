import { expect } from "chai";
import { readFileSync } from "fs";
import { basename, resolve } from "path";
import { globSync } from "tinyglobby";

import { Midi } from "../src/Midi.js";
import type { PitchBendJSON } from "../src/PitchBend.js";

describe("JSON", () => {

	context("toJSON", () => {

		it("bach 846 is converted to JSON", () => {
			const midi = new Midi(readFileSync(resolve(import.meta.dirname, "./midi/bach/bach_846.mid")));
			const json = midi.toJSON();
			expect(json).to.have.property("header");
			expect(json.header).to.have.property("tempos");
			expect(json.header.tempos).is.an("array");
			expect(json.header).to.have.property("timeSignatures");
			expect(json.header.timeSignatures).is.an("array");
			expect(json.header).to.have.property("name");
			expect(json.header.name).is.an("string");
			expect(json.header).to.have.property("ppq");
			expect(json.header.ppq).is.an("number");
			expect(json.header.keySignatures).is.an("array");
			expect(json.header.keySignatures[0]).to.have.property("key");

			expect(json).to.have.property("tracks");
			expect(json.tracks[0]).to.have.property("notes");

			expect(json.tracks[0].notes).to.be.an("array");
			expect(json.tracks[0].notes[0]).to.have.property("midi");
			expect(json.tracks[0].notes[0]).to.have.property("time");
			expect(json.tracks[0].notes[0]).to.have.property("duration");
			expect(json.tracks[0].notes[0]).to.have.property("ticks");

			expect(json.tracks[0].controlChanges).to.be.an("object");
			expect(json.tracks[0].controlChanges[91]).to.be.an("array");
			expect(json.tracks[0].controlChanges[91][0]).to.have.property("ticks");
			expect(json.tracks[0].controlChanges[91][0]).to.have.property("time");
			expect(json.tracks[0].controlChanges[91][0]).to.have.property("number");
			expect(json.tracks[0].controlChanges[91][0]).to.have.property("value");
		});

		it("claire de lune is converted to JSON", () => {
			const midi = new Midi(readFileSync(resolve(import.meta.dirname, "./midi/debussy/claire_de_lune.mid")));
			const json = midi.toJSON();
			expect(json).to.have.property("header");
			expect(json.header).to.have.property("tempos");
			expect(json.header.tempos).is.an("array");
			expect(json.header).to.have.property("timeSignatures");
			expect(json.header.timeSignatures).is.an("array");
			expect(json.header).to.have.property("name");
			expect(json.header.name).is.an("string");
			expect(json.header).to.have.property("ppq");
			expect(json.header.ppq).is.an("number");

			expect(json).to.have.property("tracks");
			expect(json.tracks).to.be.an("array");
			expect(json.tracks[0]).to.have.property("notes");

			expect(json.tracks[0].notes).to.be.an("array");
			expect(json.tracks[0].notes[0]).to.have.property("midi");
			expect(json.tracks[0].notes[0]).to.have.property("time");
			expect(json.tracks[0].notes[0]).to.have.property("duration");
			expect(json.tracks[0].notes[0]).to.have.property("ticks");

			expect(json.tracks[0].controlChanges).to.be.an("object");
			expect(json.tracks[0].controlChanges[91]).to.be.an("array");
			expect(json.tracks[0].controlChanges[91][0]).to.have.property("ticks");
			expect(json.tracks[0].controlChanges[91][0]).to.have.property("time");
			expect(json.tracks[0].controlChanges[91][0]).to.have.property("number");
			expect(json.tracks[0].controlChanges[91][0]).to.have.property("value");
		});

		const bachFiles = globSync(resolve(import.meta.dirname, "./midi/bach/*.mid"));
		bachFiles.forEach(file => {
			it(`can decode and re-encode and re-decode to the same thing - ${basename(file)}`, () => {
				const midi = new Midi(readFileSync(file));
				const encoded = midi.toArray();
				const compareTo = new Midi(encoded);

				expect(midi.name).to.equal(compareTo.name);
				expect(midi.tracks.length).to.equal(compareTo.tracks.length);
				expect(midi.header.tempos.length).to.equal(compareTo.header.tempos.length);

				expect(midi.tracks[0].notes.length).to.equal(compareTo.tracks[0].notes.length);

				expect(midi.tracks[0].notes[0].name).to.equal(compareTo.tracks[0].notes[0].name);
				expect(midi.tracks[0].notes[0].time).to.be.closeTo(compareTo.tracks[0].notes[0].time, 0.001);
				expect(midi.tracks[0].notes[0].duration).to.be.closeTo(compareTo.tracks[0].notes[0].duration, 0.001);

				if (midi.tracks[0].controlChanges.sustain) {
					expect(midi.tracks[0].controlChanges.sustain.length).to.equal(compareTo.tracks[0].controlChanges.sustain.length);
				}

				// exists in meta
				const metaEvent = midi.header.meta[0];
				const exists = compareTo.header.meta.find(e => {
					return e.type === metaEvent.type && e.text === metaEvent.text;
				});
				if (metaEvent) {
					expect(exists).to.be.ok;
				}
			});
		});
	});

	context("fromJSON", () => {

		it("can go from a json representation", () => {
			const json = JSON.parse(readFileSync(resolve(import.meta.dirname, "./midi/bach/bach_846.json")).toString());
			const midi = new Midi();
			midi.fromJSON(json);
			expect(midi.name).to.equal("Das wohltemperierte Klavier I - Praeludium und Fuge 1 in C-Dur BWV 846");
			expect(midi.header.tempos).to.have.length(358);
			expect(midi.tracks).to.have.length(10);
			expect(midi.tracks[0].notes).to.have.length(415);
			expect(midi.toJSON()).to.deep.equal(json);
		});

		const makeTrackJSON = (
			pitchBends: PitchBendJSON[],
			tempos: { bpm: number; ticks: number }[] = [{ bpm: 120, ticks: 0 }]
		) => ({
			header: {
				name: "pitch-bend-test",
				ppq: 480,
				meta: [],
				tempos,
				timeSignatures: [],
				keySignatures: [],
			},
			tracks: [
				{
					name: "lead",
					channel: 0,
					instrument: {
						number: 0,
						name: "acoustic grand piano",
						family: "piano",
					},
					controlChanges: {},
					notes: [],
					pitchBends,
				},
			],
		});

		it("restores pitchBends from ticks without hanging when time is omitted", () => {
			for (const tempos of [[{ bpm: 120, ticks: 0 }], []]) {
				const midi = new Midi();
				midi.fromJSON(
					makeTrackJSON(
						[{ value: 0.5, ticks: 480 } as PitchBendJSON],
						tempos
					)
				);

				expect(midi.tracks[0].pitchBends).to.have.length(1);
				expect(midi.tracks[0].pitchBends[0].ticks).to.equal(480);
				expect(midi.tracks[0].pitchBends[0].value).to.equal(0.5);
				expect(midi.tracks[0].pitchBends[0].time).to.equal(0.5);
				expect(midi.toJSON().tracks[0].pitchBends).to.deep.equal([
					{ ticks: 480, time: 0.5, value: 0.5 },
				]);
			}
		});

		it("preserves authoritative ticks (including 0) when time disagrees", () => {
			const midi = new Midi();
			midi.fromJSON(
				makeTrackJSON([
					{ value: -0.75, ticks: 480, time: 99 },
					{ value: 0.25, ticks: 0, time: 99 },
				])
			);

			expect(midi.toJSON().tracks[0].pitchBends).to.deep.equal([
				{ ticks: 0, time: 0, value: 0.25 },
				{ ticks: 480, time: 0.5, value: -0.75 },
			]);
		});

		it("restores pitchBends from finite time when ticks is omitted", () => {
			for (const tempos of [[{ bpm: 120, ticks: 0 }], []]) {
				const single = new Midi();
				single.fromJSON(
					makeTrackJSON(
						[{ value: 0.25, time: 0.5 } as PitchBendJSON],
						tempos
					)
				);
				expect(single.tracks[0].pitchBends).to.have.length(1);
				expect(single.tracks[0].pitchBends[0].ticks).to.equal(480);
				expect(single.tracks[0].pitchBends[0].time).to.equal(0.5);
				expect(single.toJSON().tracks[0].pitchBends).to.deep.equal([
					{ ticks: 480, time: 0.5, value: 0.25 },
				]);
			}

			const mixed = new Midi();
			mixed.fromJSON(
				makeTrackJSON([
					{ value: -0.5, ticks: 0, time: 0 },
					{ value: 0.25, time: 0.5 } as PitchBendJSON,
				])
			);
			expect(mixed.toJSON().tracks[0].pitchBends).to.deep.equal([
				{ ticks: 0, time: 0, value: -0.5 },
				{ ticks: 480, time: 0.5, value: 0.25 },
			]);
		});

		it("skips pitchBends without any finite position and round-trips valid ones", () => {
			const skipped = new Midi();
			skipped.fromJSON(
				makeTrackJSON([
					{ value: 0.1 } as PitchBendJSON,
					{ value: 0.2, ticks: NaN, time: Infinity },
					{ value: 0.5, ticks: 480, time: 0.5 },
				])
			);
			expect(skipped.toJSON().tracks[0].pitchBends).to.deep.equal([
				{ ticks: 480, time: 0.5, value: 0.5 },
			]);

			const original = new Midi();
			original.header.setTempo(120);
			const track = original.addTrack();
			track.addPitchBend({ value: 0, ticks: 0 });
			track.addPitchBend({ value: 0.75, ticks: 960 });
			const json = original.toJSON();
			const copy = new Midi();
			copy.fromJSON(json);
			expect(copy.toJSON()).to.deep.equal(json);
		});
	});
});
