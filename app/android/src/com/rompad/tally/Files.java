package com.rompad.tally;
import android.content.*;import android.database.*;import android.net.Uri;import android.os.ParcelFileDescriptor;import android.provider.OpenableColumns;import java.io.*;
/** Lends one exported file at a time to the app the person shares it with. Read only. */
public class Files extends ContentProvider {
  static final String XLSX="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  static File dir(Context c){File d=new File(c.getCacheDir(),"share");d.mkdirs();return d;}
  private File file(Uri u) throws FileNotFoundException {
    String n=u.getLastPathSegment();if(n==null||n.contains("/")||n.contains(".."))throw new FileNotFoundException();
    File f=new File(dir(getContext()),n);if(!f.isFile())throw new FileNotFoundException();return f;}
  public boolean onCreate(){return true;}
  public ParcelFileDescriptor openFile(Uri u,String mode) throws FileNotFoundException {if(!"r".equals(mode))throw new FileNotFoundException();return ParcelFileDescriptor.open(file(u),ParcelFileDescriptor.MODE_READ_ONLY);}
  public String getType(Uri u){return XLSX;}
  public Cursor query(Uri u,String[] p,String s,String[] a,String o){
    try{File f=file(u);String[] c=p==null?new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE}:p;Object[] v=new Object[c.length];
      for(int i=0;i<c.length;i++)v[i]=OpenableColumns.DISPLAY_NAME.equals(c[i])?f.getName():OpenableColumns.SIZE.equals(c[i])?(Object)f.length():null;
      MatrixCursor m=new MatrixCursor(c);m.addRow(v);return m;}catch(FileNotFoundException e){return null;}}
  public Uri insert(Uri u,ContentValues v){return null;} public int delete(Uri u,String s,String[] a){return 0;} public int update(Uri u,ContentValues v,String s,String[] a){return 0;}
}
