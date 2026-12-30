package com.englishranch.daily;
import org.junit.Test;
import static org.junit.Assert.*;
public class WordSpeechPolicyTest {
    @Test public void realCandidateNotExpectedTarget(){
        assertEquals("milk",WordSpeechPolicy.accept("MILK",new String[]{"milk"},new double[]{.8},1600));
        assertEquals("pencil case",WordSpeechPolicy.accept("pencil case",new String[]{"pencil","case"},new double[]{.8,.8},3200));
        assertEquals("u k",WordSpeechPolicy.accept("u k",new String[]{"u","k"},new double[]{.7,.8},2000));
        assertNull(WordSpeechPolicy.accept("[unk]",new String[]{"[unk]"},new double[]{1},2000));
        assertNull(WordSpeechPolicy.accept("milk",new String[]{"milk"},new double[]{.99},0));
        assertNull(WordSpeechPolicy.accept("milk",new String[]{"milk"},new double[]{.45},1600));
        assertNull(WordSpeechPolicy.accept("milk",new String[]{"rice"},new double[]{.99},1600));
        assertNull(WordSpeechPolicy.accept("milk",new String[]{"milk"},new double[]{Double.NaN},1600));
    }
}
