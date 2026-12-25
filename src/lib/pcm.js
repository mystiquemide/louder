/* global AudioWorkletProcessor, registerProcessor, sampleRate */
// Runs beside the page. Turns the mic's sound into 100 ms pieces of 16-bit numbers.
const PIECE = Math.round(sampleRate / 10);

class Pcm extends AudioWorkletProcessor {
  piece = new Int16Array(PIECE);
  filled = 0;

  process([input]) {
    for (const sample of input[0] ?? []) {
      this.piece[this.filled++] = Math.max(-1, Math.min(1, sample)) * 0x7fff;
      if (this.filled === PIECE) {
        this.port.postMessage(this.piece.buffer, [this.piece.buffer]);
        this.piece = new Int16Array(PIECE);
        this.filled = 0;
      }
    }
    return true;
  }
}

registerProcessor("pcm", Pcm);
