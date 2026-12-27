package com.englishranch.daily;

import java.security.MessageDigest;
import java.security.SecureRandom;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;

/** Local child-proof test menu gate, not an account or a security boundary. */
final class DeveloperPin {
    static final String INITIAL_SALT = "98330063b799768e6d4054828ddd99c5";
    static final String INITIAL_HASH = "70a10f2ec48753401be1625bf53d47d6b1664d23761853d74ec7ad1f142ee768";
    private static final int ITERATIONS = 120000;
    static boolean valid(String pin){return pin!=null && pin.matches("[0-9]{6,12}");}
    static String hex(byte[] b){StringBuilder out=new StringBuilder();for(byte x:b)out.append(String.format(java.util.Locale.ROOT,"%02x",x&255));return out.toString();}
    static byte[] unhex(String v){
        if(v==null || (v.length()&1)!=0)throw new IllegalArgumentException();
        byte[] out=new byte[v.length()/2];for(int i=0;i<out.length;i++)out[i]=(byte)Integer.parseInt(v.substring(i*2,i*2+2),16);return out;
    }
    static String derive(String pin,String salt) throws Exception {
        PBEKeySpec spec=new PBEKeySpec(pin.toCharArray(),unhex(salt),ITERATIONS,256);
        try{return hex(SecretKeyFactory.getInstance("PBKDF2WithHmacSHA1").generateSecret(spec).getEncoded());}
        finally{spec.clearPassword();}
    }
    static boolean matches(String pin,String salt,String hash){
        if(!valid(pin))return false;
        try{return MessageDigest.isEqual(unhex(derive(pin,salt)),unhex(hash));}catch(Exception e){return false;}
    }
    static String newSalt(){byte[] b=new byte[16];new SecureRandom().nextBytes(b);return hex(b);}
}
