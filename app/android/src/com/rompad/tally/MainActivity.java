package com.rompad.tally;
import android.app.Activity;import android.content.*;import android.net.Uri;import android.os.*;import android.print.*;import android.util.Base64;import android.webkit.*;import android.widget.Toast;import java.io.*;import java.util.*;
public class MainActivity extends Activity {
  static final String HOST="appassets.androidplatform.net",HOME="https://"+HOST+"/index.html";
  WebView web,paper;
  @Override protected void onCreate(Bundle b){
    super.onCreate(b);web=new WebView(this);setContentView(web);
    WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setTextZoom(100);s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
    web.setOverScrollMode(WebView.OVER_SCROLL_NEVER);web.setWebViewClient(new Local());web.addJavascriptInterface(new Bridge(),"Android");web.loadUrl(HOME);}
  /** The app's own screens come from inside the APK; nothing else may load in this window. */
  class Local extends WebViewClient {
    @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
      Uri u=r.getUrl();if(!HOST.equals(u.getHost()))return null;
      String p=u.getPath();if(p==null||p.contains(".."))p="/none";
      try{return new WebResourceResponse(p.endsWith(".html")?"text/html":p.endsWith(".js")?"application/javascript":p.endsWith(".json")?"application/json":p.endsWith(".woff2")?"font/woff2":"application/octet-stream",p.endsWith(".woff2")?null:"utf-8",getAssets().open("www"+p));}
      catch(IOException e){return new WebResourceResponse("text/plain","utf-8",404,"Not found",new HashMap<String,String>(),new ByteArrayInputStream(new byte[0]));}}
    @Override public boolean shouldOverrideUrlLoading(WebView v,String url){
      Uri u=Uri.parse(url);if(HOST.equals(u.getHost()))return false;
      if("https".equals(u.getScheme()))try{startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(ActivityNotFoundException e){}
      return true;}}
  void toast(String t){Toast.makeText(this,t,Toast.LENGTH_LONG).show();}
  class Bridge {
    @JavascriptInterface public void share(final String t){runOnUiThread(new Runnable(){public void run(){
      Intent i=new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,t);startActivity(Intent.createChooser(i,"Send report"));}});}
    @JavascriptInterface public void file(String name,String mime,String b64){
      final String n=name.replaceAll("[^A-Za-z0-9 ._-]","");
      try{File d=Files.dir(MainActivity.this);File[] old=d.listFiles();if(old!=null)for(File f:old)if(f.lastModified()<System.currentTimeMillis()-86400000L)f.delete();
        FileOutputStream o=new FileOutputStream(new File(d,n));try{o.write(Base64.decode(b64,Base64.DEFAULT));}finally{o.close();}}
      catch(IOException e){runOnUiThread(new Runnable(){public void run(){toast("Could not make the file. Check the phone has free space.");}});return;}
      final Uri u=new Uri.Builder().scheme("content").authority("com.rompad.tally.files").appendPath(n).build();
      runOnUiThread(new Runnable(){public void run(){Intent i=new Intent(Intent.ACTION_SEND).setType(Files.XLSX).putExtra(Intent.EXTRA_STREAM,u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);i.setClipData(ClipData.newRawUri(n,u));startActivity(Intent.createChooser(i,"Send file"));}});}
    @JavascriptInterface public void print(final String title,final String html){runOnUiThread(new Runnable(){public void run(){
      paper=new WebView(MainActivity.this);paper.setWebViewClient(new WebViewClient(){@Override public void onPageFinished(WebView v,String u){
        PrintManager m=(PrintManager)getSystemService(PRINT_SERVICE);
        try{m.print(title,v.createPrintDocumentAdapter(title),new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4.asLandscape()).build());}catch(Exception e){toast("Printing is not available on this phone.");}}});
      paper.loadDataWithBaseURL(null,html,"text/html","utf-8",null);}});}
    @JavascriptInterface public void buzz(){Vibrator v=(Vibrator)getSystemService(VIBRATOR_SERVICE);if(v!=null&&v.hasVibrator())v.vibrate(35);}
  }
  @Override public void onBackPressed(){web.evaluateJavascript("window.RPUI?RPUI.back():0",new ValueCallback<String>(){public void onReceiveValue(String r){if(!"1".equals(r))moveTaskToBack(true);}});}
  @Override protected void onPause(){super.onPause();CookieManager.getInstance().flush();}
  @Override protected void onDestroy(){if(web!=null)web.destroy();super.onDestroy();}
}
