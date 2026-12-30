package com.englishranch.daily;

import java.util.Locale;

// No expected target is given to the recognition engine. Compare the actual
// recognized vocabulary candidate with the lesson word in the WebView.
final class WordSpeechPolicy {
    private WordSpeechPolicy() {}
    static String normalize(String raw) {
        return raw == null ? "" : raw.trim().toLowerCase(Locale.US).replaceAll("\\s+", " ");
    }
    static boolean validPhrase(String phrase) {
        return phrase != null && phrase.length() <= 40 && phrase.matches("[a-z]+(?: [a-z]+){0,4}");
    }
    static String accept(String raw, String[] words, double[] confidence, int voicedSamples) {
        String phrase = normalize(raw);
        if (!validPhrase(phrase) || voicedSamples < 960 || words == null || confidence == null
                || words.length == 0 || words.length != confidence.length) return null;
        String[] expected = phrase.split(" ");
        if (expected.length != words.length) return null;
        double mean=0;
        for(int i=0;i<words.length;i++){
            double c=confidence[i];
            if(!expected[i].equals(normalize(words[i])) || Double.isNaN(c) || Double.isInfinite(c)
                    || c<0.40 || c>1.0)return null;
            mean+=c;
        }
        return mean/words.length >= 0.60 ? phrase : null;
    }
}
