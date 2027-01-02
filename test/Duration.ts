import { expect } from "chai";
import { writeMidi } from "midi-file";

import { Midi } from "../src/Midi.js";

context("Track duration", () => {
	it("counts the silent tail at the tempo in effect there", () => {
		const midi = new Midi(writeMidi({
			header: { format: 1, numTracks: 2, ticksPerBeat: 480 },
			tracks: [
				[
					{ deltaTime: 0, type: "setTempo", microsecondsPerBeat: 500000 },
					{ deltaTime: 480, type: "setTempo", microsecondsPerBeat: 1000000 },
					{ deltaTime: 480, type: "endOfTrack" },
				],
				[
					{ deltaTime: 0, type: "noteOn", channel: 0, noteNumber: 0, velocity: 1 },
					{ deltaTime: 240, type: "noteOff", channel: 0, noteNumber: 0, velocity: 0 },
					{ deltaTime: 720, type: "endOfTrack" },
				],
			],
		}));

		expect(midi.tracks).to.have.length(1);
		expect(midi.tracks[0].durationTicks).to.equal(960);
		expect(midi.tracks[0].duration).to.equal(1.5);
		expect(midi.durationTicks).to.equal(960);
		expect(midi.duration).to.equal(1.5);

		const copy = new Midi(midi.toArray());
		expect(copy.tracks).to.have.length(1);
		expect(copy.tracks[0].endOfTrackTicks).to.equal(960);
		expect(copy.duration).to.equal(1.5);
	});

	it("keeps a silent track's end marker when writing", () => {
		const midi = new Midi();
		expect(midi.duration).to.equal(0);
		expect(midi.durationTicks).to.equal(0);
		const track = midi.addTrack();
		expect(track.duration).to.equal(0);
		track.endOfTrackTicks = 480;

		const copy = new Midi(midi.toArray());
		expect(copy.tracks[0].endOfTrackTicks).to.equal(480);
		expect(copy.duration).to.equal(0.5);
	});

	it("uses the longest track and lets an editor trim its tail", () => {
		const midi = new Midi();
		const track = midi.addTrack();
		track.addNote({ midi: 0, ticks: 0, durationTicks: 240 });
		track.endOfTrackTicks = 960;
		midi.addTrack().endOfTrackTicks = 480;

		const copy = new Midi(midi.toArray());
		expect(copy.durationTicks).to.equal(960);
		copy.tracks[0].endOfTrackTicks = undefined;
		expect(copy.durationTicks).to.equal(480);
		expect(new Midi(copy.toArray()).tracks[0].durationTicks).to.equal(240);
	});

	it("does not cut off notes that extend beyond an old end marker", () => {
		const midi = new Midi();
		const track = midi.addTrack();
		track.addNote({ midi: 0, ticks: 0, durationTicks: 480 });
		track.addNote({ midi: 1, ticks: 120, durationTicks: 60 });
		track.endOfTrackTicks = 240;

		expect(track.durationTicks).to.equal(480);
		expect(new Midi(midi.toArray()).durationTicks).to.equal(480);
	});

	it("measures the tail from the last event, including control changes", () => {
		const midi = new Midi();
		const track = midi.addTrack();
		track.endOfTrackTicks = 960;
		track.addCC({ number: 7, ticks: 720, value: 0.5 });

		const copy = new Midi(midi.toArray());
		expect(copy.tracks[0].endOfTrackTicks).to.equal(960);
	});

	it("extends the duration when controller events move past the end marker", () => {
		const midi = new Midi();
		const track = midi.addTrack();
		track.endOfTrackTicks = 120;
		track.addCC({ number: 7, ticks: 240, value: 0.5 });
		expect(track.durationTicks).to.equal(240);
		track.addPitchBend({ ticks: 480, value: 0 });
		expect(track.durationTicks).to.equal(480);
		expect(new Midi(midi.toArray()).durationTicks).to.equal(480);
	});

	it("ignores cleared control change lanes when computing duration", () => {
		const midi = new Midi();
		const track = midi.addTrack();
		track.addCC({ number: 64, ticks: 240, value: 1 });
		track.controlChanges.sustain = null;
		expect(track.durationTicks).to.equal(0);
		expect(track.duration).to.equal(0);
	});

	it("preserves endOfTrackTicks across tracks split by program or channel", () => {
		const midi = new Midi(writeMidi({
			header: { format: 1, numTracks: 1, ticksPerBeat: 480 },
			tracks: [
				[
					{ deltaTime: 0, type: "setTempo", microsecondsPerBeat: 500000 },
					{ deltaTime: 0, type: "controller", channel: 0, controllerType: 7, value: 100 },
					{ deltaTime: 0, type: "programChange", channel: 0, programNumber: 33 },
					{ deltaTime: 0, type: "noteOn", channel: 0, noteNumber: 33, velocity: 80 },
					{ deltaTime: 480, type: "noteOff", channel: 0, noteNumber: 33, velocity: 0 },
					{ deltaTime: 480, type: "endOfTrack" },
				],
			],
		}));

		expect(midi.tracks).to.have.length(1);
		expect(midi.tracks[0].endOfTrackTicks).to.equal(960);
		expect(midi.header.ticksToSeconds(midi.tracks[0].endOfTrackTicks)).to.equal(1);
	});

	it("handles a raw track containing only an endOfTrack event", () => {
		const midi = new Midi(writeMidi({
			header: { format: 1, numTracks: 2, ticksPerBeat: 480 },
			tracks: [
				[{ deltaTime: 0, type: "endOfTrack" }],
				[{ deltaTime: 480, type: "endOfTrack" }],
			],
		}));

		expect(midi.tracks).to.have.length(1);
		expect(midi.tracks[0].endOfTrackTicks).to.equal(480);
		expect(midi.duration).to.equal(0.5);
	});
});
