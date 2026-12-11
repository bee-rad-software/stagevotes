const { test } = require('node:test');
const assert = require('node:assert/strict');
const { initialTrivia } = require('../lib/musicTrivia.ts');
const { triviaClipKeys, triviaClipType } = require('../lib/triviaClipStorage.ts');

test('saved clips follow the answer key across games and question reorderings', () => {
  const original = initialTrivia();
  const keys = triviaClipKeys(original);
  const next = structuredClone(original);
  assert.equal(keys.size, 10);
  assert.equal(keys.get('0:0'), undefined);
  next.rounds[1].questions.reverse();
  assert.equal(triviaClipKeys(next).get('1:9'), keys.get('1:0'));
  next.rounds[1].questions[9].parts[1].answer = 'Different Artist';
  assert.notEqual(triviaClipKeys(next).get('1:9'), keys.get('1:0'));
});

test('only supported audio filename extensions are assigned audio content types', () => {
  assert.equal(triviaClipType('song.MP3'), 'audio/mpeg');
  assert.equal(triviaClipType('song.wav'), 'audio/wav');
  assert.equal(triviaClipType('song.mp3.html'), null);
  assert.equal(triviaClipType('song.constructor'), null);
});

test('themed games reuse only matching venue clips', () => {
  const mix = triviaClipKeys(initialTrivia('music-mix'));
  const bar = triviaClipKeys(initialTrivia('bar-favorites'));
  assert.equal(bar.get('1:0'), mix.get('1:5')); // Sweet Caroline
  assert.equal(bar.get('1:8'), mix.get('1:0')); // Are You Gonna Be My Girl
  assert.notEqual(bar.get('1:0'), mix.get('1:0'));
});
