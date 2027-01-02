import type {
	MidiControllerEvent, MidiData, MidiEndOfTrackEvent,
	MidiEvent, MidiKeySignatureEvent,
	MidiNoteOffEvent, MidiNoteOnEvent, MidiPitchBendEvent,
	MidiProgramChangeEvent, MidiSetTempoEvent, MidiTextEvent,
	MidiTimeSignatureEvent, MidiTrackNameEvent
} from "midi-file";
import { writeMidi } from "midi-file";

import { ControlChange } from "./ControlChange.js";
import { KeySignatureEvent, keySignatureKeys, MetaEvent, TempoEvent, TimeSignatureEvent } from "./Header.js";
import { Midi } from "./Midi.js";
import { Note } from "./Note.js";
import { PITCH_BEND_SCALE, PitchBend } from "./PitchBend.js";
import { Track } from "./Track.js";

/** Used to add `absoluteTime` property. */
type WithAbsoluteTime = { absoluteTime: number };

function encodeNote(note: Note, channel: number): [
	(MidiNoteOnEvent & WithAbsoluteTime),
	(MidiNoteOffEvent & WithAbsoluteTime)
] {
	return [{
		absoluteTime: note.ticks,
		channel,
		deltaTime: 0,
		noteNumber: note.midi,
		type: "noteOn",
		velocity: Math.floor(note.velocity * 127),
	},
	{
		absoluteTime: note.ticks + note.durationTicks,
		channel,
		deltaTime: 0,
		noteNumber: note.midi,
		type: "noteOff",
		velocity: Math.floor(note.noteOffVelocity * 127),
	}];
}

function encodeNotes(track: Track): Array<MidiNoteOnEvent | MidiNoteOffEvent> {
	return track.notes.flatMap(note => encodeNote(note, track.channel));
}

function encodeControlChange(
	cc: ControlChange,
	channel: number
): (MidiControllerEvent & WithAbsoluteTime) {
	return {
		absoluteTime: cc.ticks,
		channel,
		controllerType: cc.number,
		deltaTime: 0,
		type: "controller",
		value: Math.floor(cc.value * 127),
	};
}

function encodeControlChanges(track: Track): MidiControllerEvent[] {
	const controlChanges: MidiControllerEvent[] = [];
	for (let i = 0; i < 127; i++) {
		if (track.controlChanges.hasOwnProperty(i)) {
			track.controlChanges[i].forEach((cc: ControlChange) => {
				controlChanges.push(encodeControlChange(cc, track.channel));
			});
		}
	}
	return controlChanges;
}

function encodePitchBend(
	pb: PitchBend,
	channel: number
): (MidiPitchBendEvent & WithAbsoluteTime) {
	// Scale normalized [-1, 1] back to signed 14-bit [-2^13, 2^13 - 1]
	// and clamp so +1 does not overflow 14 bits and wrap around to -1.
	const value = Math.max(
		-PITCH_BEND_SCALE,
		Math.min(PITCH_BEND_SCALE - 1, Math.round(pb.value * PITCH_BEND_SCALE))
	);
	return {
		absoluteTime: pb.ticks,
		channel,
		deltaTime: 0,
		type: "pitchBend",
		value,
	};
}

function encodePitchBends(track: Track): MidiPitchBendEvent[] {
	const pitchBends: MidiPitchBendEvent[] = [];
	track.pitchBends.forEach((pb: PitchBend) => {
		pitchBends.push(encodePitchBend(pb, track.channel));
	});	
	return pitchBends;
}

function encodeInstrument(track: Track): (MidiProgramChangeEvent & WithAbsoluteTime) {
	return {
		absoluteTime: 0,
		channel: track.channel,
		deltaTime: 0,
		programNumber: track.instrument.number,
		type: "programChange",
	};
}

function encodeTrackName(name: string): (MidiTrackNameEvent & WithAbsoluteTime) {
	return {
		absoluteTime: 0,
		deltaTime: 0,
		meta: true,
		text: name,
		type: "trackName",
	};
}

function encodeTempo(tempo: TempoEvent): (MidiSetTempoEvent & WithAbsoluteTime) {
	return {
		absoluteTime: tempo.ticks,
		deltaTime: 0,
		meta: true,
		microsecondsPerBeat: Math.floor(60000000 / tempo.bpm),
		type: "setTempo",
	};
}

function encodeTimeSignature(timeSig: TimeSignatureEvent): (MidiTimeSignatureEvent & WithAbsoluteTime) {
	return {
		absoluteTime: timeSig.ticks,
		deltaTime: 0,
		denominator: timeSig.timeSignature[1],
		meta: true,
		metronome: 24,
		numerator: timeSig.timeSignature[0],
		thirtyseconds: 8,
		type: "timeSignature",
	};
}

// function encodeMeta(event: )

function encodeKeySignature(keySig: KeySignatureEvent): (MidiKeySignatureEvent & WithAbsoluteTime) {
	const scale = keySig.scale === "major" ? 0 : 1;
	const keyIndex = keySignatureKeys[scale].indexOf(keySig.key);
	return {
		absoluteTime: keySig.ticks,
		deltaTime: 0,
		key: keyIndex - 7,
		meta: true,
		scale: scale,
		type: "keySignature",
	};
}

function encodeText(
	textEvent: (MetaEvent & { ticks: number; })
): (MidiTextEvent & WithAbsoluteTime) {
	return {
		absoluteTime: textEvent.ticks,
		deltaTime: 0,
		meta: true,
		text: textEvent.text,
		type: textEvent.type,
	} as (MidiTextEvent & WithAbsoluteTime);
}

/**
 * Convert the MIDI object to an array.
 */
export function encode(midi: Midi): Uint8Array {
	const midiData: MidiData = {
		header: {
			format: 1,
			numTracks: midi.tracks.length + 1,
			ticksPerBeat: midi.header.ppq,
		},
		tracks: [
			[
				// The name data.
				{
					absoluteTime: 0,
					deltaTime: 0,
					meta: true,
					text: midi.header.name,
					type: "trackName",
				} as MidiTrackNameEvent,
				...midi.header.keySignatures.map(keySig => encodeKeySignature(keySig)),
				// and all the meta events (cloned for safety)
				...midi.header.meta.map(e => encodeText(e)),
				// the first track is all the tempo data
				...midi.header.tempos.map(tempo => encodeTempo(tempo)),
				// and the time signature data.
				...midi.header.timeSignatures.map(timeSig => encodeTimeSignature(timeSig)),
			],
			// The remaining tracks.
			...midi.tracks.map((track) => {
				return [
					// Add the name
					encodeTrackName(track.name),
					// the instrument
					encodeInstrument(track),
					// add the notes
					...encodeNotes(track),
					// and the control changes
					...encodeControlChanges(track),
					// and the pitch bends.
					...encodePitchBends(track)
				];
			}),
		],
	};

	// Sort and set `deltaTime` of all of the tracks.
	midiData.tracks = midiData.tracks.map((track: (MidiEvent & WithAbsoluteTime)[], index) => {
		track = track.sort((a, b) => a.absoluteTime - b.absoluteTime);
		
		let lastTime = 0;
		track.forEach(note => {
			note.deltaTime = note.absoluteTime - lastTime;
			lastTime = note.absoluteTime;
			delete note.absoluteTime;
		});

		// The first track holds header events and has no matching Track.
		const end = index > 0 ? midi.tracks[index - 1].endOfTrackTicks : undefined;
		track.push({
			deltaTime: Math.max(0, (end ?? lastTime) - lastTime),
			meta: true,
			type: "endOfTrack",
		} as (MidiEndOfTrackEvent & WithAbsoluteTime));
		return track;
	});

	// Rreturn `midiData`.
	return new Uint8Array(writeMidi(midiData));
}
