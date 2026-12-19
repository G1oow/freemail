const vowelSyllables = ["a", "e", "i", "o", "u", "ai", "ei", "ou", "ia", "io"];
const consonantSyllables = ["b", "c", "d", "f", "g", "h", "j", "k", "l", "m", "n", "p", "r", "s", "t", "v", "w", "x", "y", "z"];
const commonSyllables = [
  "al", "an", "ar", "er", "in", "on", "en", "el", "or", "ir",
  "la", "le", "li", "lo", "lu", "ra", "re", "ri", "ro", "ru",
  "na", "ne", "ni", "no", "nu", "ma", "me", "mi", "mo", "mu",
  "ta", "te", "ti", "to", "tu", "sa", "se", "si", "so", "su",
  "ca", "ce", "ci", "co", "cu", "da", "de", "di", "do", "du",
  "fa", "fe", "fi", "fo", "fu", "ga", "ge", "gi", "go", "gu",
  "ba", "be", "bi", "bo", "bu", "va", "ve", "vi", "vo", "vu",
];
const nameFragments = [
  "alex", "max", "sam", "ben", "tom", "joe", "leo", "kai", "ray", "jay",
  "anna", "emma", "lily", "lucy", "ruby", "zoe", "eva", "mia", "ava", "ivy",
  "chen", "wang", "yang", "zhao", "liu", "lin", "zhou", "wu", "xu", "sun",
];

function pick(list: string[]): string {
  return list[Math.floor(Math.random() * list.length)] ?? "";
}

/** 生成自然发音的单词 */
function makeNaturalWord(targetLen: number): string {
  let word = "";
  let lastWasVowel = false;
  let attempts = 0;
  const maxAttempts = 50;

  while (word.length < targetLen && attempts < maxAttempts) {
    attempts += 1;
    let syllable: string;

    if (word.length === 0) {
      if (Math.random() < 0.3 && targetLen >= 4) {
        const fragment = pick(nameFragments);
        syllable = fragment.length <= targetLen ? fragment : pick(commonSyllables);
      } else {
        syllable = pick(commonSyllables);
      }
    } else {
      const rand = Math.random();
      if (rand < 0.6) syllable = pick(commonSyllables);
      else if (rand < 0.8) syllable = lastWasVowel ? pick(consonantSyllables) : pick(vowelSyllables);
      else syllable = pick(commonSyllables);
    }

    if (word.length + syllable.length <= targetLen) {
      word += syllable;
      lastWasVowel = /[aeiou]$/.test(syllable);
    } else {
      const remaining = targetLen - word.length;
      const shortSyllables = [...vowelSyllables, ...consonantSyllables].filter(
        (s) => s.length === 1 && s.length <= remaining
      );
      if (shortSyllables.length > 0) word += pick(shortSyllables);
      break;
    }
  }

  return word.length > targetLen ? word.slice(0, targetLen) : word;
}

/** 生成随机人名风格的 ID（4-32 位；超过 12 位用下划线分成两段） */
export function generateRandomId(length = 8): string {
  const len = Math.max(4, Math.min(32, Number(length) || 8));
  if (len <= 12) return makeNaturalWord(len).toLowerCase();
  const firstLen = Math.max(3, Math.floor((len - 1) * 0.4));
  const lastLen = Math.max(3, len - 1 - firstLen);
  return `${makeNaturalWord(firstLen)}_${makeNaturalWord(lastLen)}`.toLowerCase();
}
