package dev.pablosouza.onkita

import android.app.Activity
import android.graphics.BitmapFactory
import android.util.Base64
import android.view.ViewGroup
import android.webkit.WebView
import androidx.camera.core.FocusMeteringAction
import androidx.camera.view.PreviewView
import androidx.core.content.ContextCompat
import androidx.core.view.children
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.TauriPlugin
import app.tauri.barcodescanner.BarcodeScannerPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.JSArray
import app.tauri.plugin.JSObject
import app.tauri.plugin.Plugin
import com.google.android.gms.tasks.Tasks
import com.google.mlkit.vision.barcode.BarcodeScannerOptions
import com.google.mlkit.vision.barcode.BarcodeScanning
import com.google.mlkit.vision.barcode.common.Barcode
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions

@InvokeArg
class ReadArgs {
  lateinit var data: String
}

/** A point of the page, from 0 to 1. */
@InvokeArg
class FocusArgs {
  var x: Float = 0.5f
  var y: Float = 0.5f
}

/** Reads the text and book barcodes in a photo on the device, for `src-tauri/src/ocr.rs`. */
@TauriPlugin
class OcrPlugin(private val activity: Activity) : Plugin(activity) {
  private var webView: WebView? = null

  override fun load(webView: WebView) {
    super.load(webView)
    this.webView = webView
  }

  private val reader by lazy { TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS) }
  private val barcodes by lazy {
    BarcodeScanning.getClient(BarcodeScannerOptions.Builder().setBarcodeFormats(Barcode.FORMAT_EAN_13).build())
  }

  @Command
  fun read(invoke: Invoke) {
    val bytes = Base64.decode(invoke.parseArgs(ReadArgs::class.java).data, Base64.DEFAULT)
    val photo = BitmapFactory.decodeByteArray(bytes, 0, bytes.size) ?: return invoke.reject("badImage")
    val height = photo.height.toDouble()
    val picture = InputImage.fromBitmap(photo, 0)
    val text = reader.process(picture)
    val codes = barcodes.process(picture)
    Tasks.whenAllComplete(text, codes).addOnCompleteListener {
      if (!text.isSuccessful && !codes.isSuccessful) {
        invoke.reject(text.exception?.message ?: "badImage")
        return@addOnCompleteListener
      }
      val lines = JSArray()
      if (codes.isSuccessful) {
        for (code in codes.result) code.rawValue?.let { lines.put(line(it, 0.0, 0.0)) }
      }
      if (text.isSuccessful) {
        for (found in text.result.textBlocks.flatMap { it.lines }) {
          val box = found.boundingBox ?: continue
          lines.put(line(found.text, box.top / height, box.height() / height))
        }
      }
      invoke.resolve(JSObject().apply { put("lines", lines) })
    }
  }

  /** Focuses the barcode scanner's camera, which has no such command, on what was touched. */
  @Command
  fun focus(invoke: Invoke) {
    val args = invoke.parseArgs(FocusArgs::class.java)
    activity.runOnUiThread {
      val camera = BarcodeScannerPlugin.getActiveCamera()
      val picture = (webView?.parent as? ViewGroup)?.children?.filterIsInstance<PreviewView>()?.lastOrNull()
      if (camera == null || picture == null) return@runOnUiThread invoke.reject("noCamera")
      val point = picture.meteringPointFactory.createPoint(args.x * picture.width, args.y * picture.height)
      val focusing = camera.cameraControl.startFocusAndMetering(FocusMeteringAction.Builder(point).build())
      focusing.addListener({
        // it fails when another touch, or closing the camera, comes first
        val focused = runCatching { focusing.get().isFocusSuccessful }.getOrDefault(false)
        invoke.resolve(JSObject().apply { put("focused", focused) })
      }, ContextCompat.getMainExecutor(activity))
    }
  }

  private fun line(text: String, top: Double, height: Double) = JSObject().apply {
    put("text", text)
    put("top", top)
    put("height", height)
  }
}
