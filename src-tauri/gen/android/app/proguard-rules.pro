# ML Kit (OcrPlugin.kt, the barcode scanner) finds its parts by name, from the manifest: without
# their constructors, reading photos and barcodes fails in release builds only.
-keep class * implements com.google.firebase.components.ComponentRegistrar { <init>(); }
