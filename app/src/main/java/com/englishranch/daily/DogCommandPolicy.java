package com.englishranch.daily;

import java.util.Locale;

// A small, explicit command whitelist. Never execute arbitrary recognized speech.
final class DogCommandPolicy {
    static final String GRAMMAR = "[\"sit\",\"stay\",\"come back home\",\"go have fun\",\"[unk]\"]";
    private DogCommandPolicy() {}
    static String normalize(String raw) {
        if (raw == null) return "";
        return raw.trim().toLowerCase(Locale.US).replaceAll("\\s+", " ");
    }
    static boolean known(String phrase) {
        return "sit".equals(phrase) || "stay".equals(phrase)
                || "come back home".equals(phrase) || "go have fun".equals(phrase);
    }
    // The grammar includes an unknown token to avoid forcing unrelated utterances
    // into commands. The extra word-level confidence/audio gate rejects weak results.
    static String accept(String raw, String[] words, double[] confidence, int voicedSamples) {
        String phrase = normalize(raw);
        if (!known(phrase) || voicedSamples < 1280 || words == null || confidence == null
                || words.length != confidence.length || words.length == 0) return null;
        String[] expected = phrase.split(" ");
        if (expected.length != words.length) return null;
        double mean = 0;
        for (int i = 0; i < expected.length; i++) {
            double c = confidence[i];
            if (!expected[i].equals(normalize(words[i])) || Double.isNaN(c)
                    || Double.isInfinite(c) || c < 0.45 || c > 1.0) return null;
            mean += c;
        }
        return mean / words.length >= (words.length == 1 ? 0.68 : 0.64) ? phrase : null;
    }
}
