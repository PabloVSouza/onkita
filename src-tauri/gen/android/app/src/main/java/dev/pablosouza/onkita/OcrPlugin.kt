package dev.pablosouza.onkita

import android.app.Activity
import android.graphics.BitmapFactory
import android.util.Base64
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.JSArray
import app.tauri.plugin.JSObject
import app.tauri.plugin.Plugin
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions

@InvokeArg
class ReadArgs {
  lateinit var data: String
}

/** Reads the text in a photo on the device, for `src-tauri/src/ocr.rs`. */
@TauriPlugin
class OcrPlugin(activity: Activity) : Plugin(activity) {
  private val reader by lazy { TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS) }

  @Command
  fun read(invoke: Invoke) {
    val bytes = Base64.decode(invoke.parseArgs(ReadArgs::class.java).data, Base64.DEFAULT)
    val photo = BitmapFactory.decodeByteArray(bytes, 0, bytes.size) ?: return invoke.reject("badImage")
    val height = photo.height.toDouble()
    reader.process(InputImage.fromBitmap(photo, 0))
      .addOnSuccessListener { found ->
        val lines = JSArray()
        for (line in found.textBlocks.flatMap { it.lines }) {
          val box = line.boundingBox ?: continue
          lines.put(JSObject().apply {
            put("text", line.text)
            put("top", box.top / height)
            put("height", box.height() / height)
          })
        }
        invoke.resolve(JSObject().apply { put("lines", lines) })
      }
      .addOnFailureListener { invoke.reject(it.message ?: "badImage") }
  }
}
