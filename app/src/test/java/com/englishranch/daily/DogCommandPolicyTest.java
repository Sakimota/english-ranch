package com.englishranch.daily;
import org.junit.Test;
import static org.junit.Assert.*;
public class DogCommandPolicyTest {
    private static String match(String s,double... c){return DogCommandPolicy.accept(s,s.split(" "),c,3000);}
    @Test public void fourCommandsOnly(){
        assertEquals("sit",match("sit",.9));assertEquals("stay",match("stay",.95));
        assertEquals("come back home",match("come back home",.85,.95,.8));
        assertEquals("go have fun",match("go have fun",.8,.9,.8));
        assertEquals("sit",DogCommandPolicy.accept(" SIT ",new String[]{"sit"},new double[]{.9},2000));
        assertNull(match("sit down",.99,.99));assertNull(match("[unk]",.99));
        assertNull(match("go have fun stay",.9,.9,.9,.9));assertNull(match("hello",.99));
    }
    @Test public void rejectSilenceAndUncertainResults(){
        assertNull(DogCommandPolicy.accept("sit",new String[]{"sit"},new double[]{.99},0));
        assertNull(match("stay",.50));assertNull(match("go have fun",.95,.3,.95));
        assertNull(match("sit",Double.NaN));assertNull(match("sit",1.5));
        assertNull(DogCommandPolicy.accept("sit",new String[]{"stay"},new double[]{.99},4000));
        assertNull(DogCommandPolicy.accept("come back home",new String[]{"come","back","home"},new double[]{.99},4000));
    }
}
