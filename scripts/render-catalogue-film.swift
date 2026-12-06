// macOS only. Run from the repository root: swift scripts/render-catalogue-film.swift
import AppKit
import AVFoundation

let root = URL(fileURLWithPath: FileManager.default.currentDirectoryPath)
let out = root.appendingPathComponent("public/media/catalogue")
try FileManager.default.createDirectory(at: out, withIntermediateDirectories: true)
let movie = out.appendingPathComponent("measurement-introduction.mp4")
let scratch = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
try FileManager.default.createDirectory(at: scratch, withIntermediateDirectories: false)
let temporary = scratch.appendingPathComponent("intro.mp4")
defer { try? FileManager.default.removeItem(at: scratch) }
let scenes = [
    ("HSM10", "Flow", "Moving liquid carries heat away from the probe. The switch detects the change without a paddle.", "hsm10-thermal-flow-switch"),
    ("HWS10", "Point level", "A magnetic float follows the liquid surface. As it passes a reed inside the rod, the contact closes.", "hws10-float-level-switch"),
    ("HPS10", "Continuous level", "A submerged probe measures the pressure of the liquid above it. For a known density, that pressure gives the level.", "hps10-submersible-level-transmitter"),
    ("PCC100", "Pressure", "The controller displays pressure locally. Relay outputs let the control system act on set-points.", "pcc100-pressure-controller")
]
let w = 960, h = 540, fps = 12, seconds = 6
let white = NSColor.white, ink = NSColor(srgbRed: 0.07, green: 0.14, blue: 0.20, alpha: 1)
let blue = NSColor(srgbRed: 0.40, green: 0.82, blue: 0.96, alpha: 1)
let writer = try AVAssetWriter(url: temporary, fileType: .mp4)
writer.shouldOptimizeForNetworkUse = true
let input = AVAssetWriterInput(mediaType: .video, outputSettings: [
    AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: w, AVVideoHeightKey: h,
    AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: 650000, AVVideoMaxKeyFrameIntervalKey: fps * seconds]
])
let adapter = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: [
    kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA,
    kCVPixelBufferWidthKey as String: w, kCVPixelBufferHeightKey as String: h,
    kCVPixelBufferCGImageCompatibilityKey as String: true, kCVPixelBufferCGBitmapContextCompatibilityKey as String: true
])
writer.add(input)
func check(_ ok: Bool) { if !ok { fatalError(writer.error?.localizedDescription ?? "Media generation failed") } }
check(writer.startWriting()); writer.startSession(atSourceTime: .zero)
func text(_ string: String, _ rect: CGRect, _ size: CGFloat, _ color: NSColor, _ weight: NSFont.Weight = .regular) {
    let p = NSMutableParagraphStyle(); p.lineSpacing = 3
    (string as NSString).draw(with: rect, options: [.usesLineFragmentOrigin, .usesFontLeading], attributes: [
        .font: NSFont.systemFont(ofSize: size, weight: weight), .foregroundColor: color, .paragraphStyle: p
    ])
}
var vtt = "WEBVTT\n\n"
for (i, scene) in scenes.enumerated() {
    let (model, title, copy, slug) = scene
    guard let image = NSImage(contentsOf: root.appendingPathComponent("public/images/products/\(slug).jpg")) else { fatalError(slug) }
    let start = i * seconds
    vtt += String(format: "00:00:%02d.000 --> 00:00:%02d.000\n", start, start + seconds) + "\(model) · \(title). \(copy)\n\n"
    for frame in 0..<(fps * seconds) { autoreleasepool {
        while !input.isReadyForMoreMediaData { check(writer.status == .writing); Thread.sleep(forTimeInterval: 0.003) }
        var buffer: CVPixelBuffer?; check(CVPixelBufferPoolCreatePixelBuffer(nil, adapter.pixelBufferPool!, &buffer) == kCVReturnSuccess)
        let b = buffer!; CVPixelBufferLockBaseAddress(b, [])
        let ctx = CGContext(data: CVPixelBufferGetBaseAddress(b), width: w, height: h, bitsPerComponent: 8, bytesPerRow: CVPixelBufferGetBytesPerRow(b), space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGBitmapInfo.byteOrder32Little.rawValue | CGImageAlphaInfo.premultipliedFirst.rawValue)!
        NSGraphicsContext.saveGraphicsState(); NSGraphicsContext.current = NSGraphicsContext(cgContext: ctx, flipped: false)
        white.setFill(); CGRect(x: 0, y: 0, width: w, height: h).fill(); ink.setFill(); CGRect(x: 0, y: 0, width: 492, height: h).fill()
        text("HSM Sensor   /   Catalogue introduction", CGRect(x: 38, y: 465, width: 440, height: 36), 20, white, .medium)
        text(model, CGRect(x: 38, y: 349, width: 410, height: 36), 23, blue, .semibold)
        text(title, CGRect(x: 36, y: 259, width: 456, height: 88), 49, white, .semibold)
        text(copy, CGRect(x: 38, y: 57, width: 418, height: 187), 27, white)
        let progress = CGFloat(frame) / CGFloat(fps * seconds - 1)
        let scale = min(400 / image.size.width, 420 / image.size.height) * (0.97 + 0.03 * progress)
        let iw = image.size.width * scale, ih = image.size.height * scale
        image.draw(in: CGRect(x: 727 - iw / 2, y: 270 - ih / 2, width: iw, height: ih), from: .zero, operation: .sourceOver, fraction: 1)
        for j in 0..<scenes.count { (j == i ? blue : NSColor.darkGray).setFill(); CGRect(x: 38 + 50 * j, y: 34, width: 42, height: 4).fill() }
        if frame == 0 && (i == 0 || model == "HWS10") {
            let poster = i == 0 ? out.appendingPathComponent("measurement-introduction.jpg")
                : root.appendingPathComponent("public/media/products/hws10-catalogue-film.jpg")
            let bmp = NSBitmapImageRep(cgImage: ctx.makeImage()!)
            try! bmp.representation(using: .jpeg, properties: [.compressionFactor: 0.86])!.write(to: poster)
        }
        NSGraphicsContext.restoreGraphicsState(); CVPixelBufferUnlockBaseAddress(b, [])
        check(adapter.append(b, withPresentationTime: CMTime(value: Int64(start * fps + frame), timescale: Int32(fps))))
    } }
}
writer.endSession(atSourceTime: CMTime(value: Int64(scenes.count * seconds), timescale: 1)); input.markAsFinished()
let finished = DispatchSemaphore(value: 0); writer.finishWriting { finished.signal() }; finished.wait(); check(writer.status == .completed)
try Data(contentsOf: temporary).write(to: movie, options: .atomic)
try (vtt.trimmingCharacters(in: .newlines) + "\n").write(to: out.appendingPathComponent("measurement-introduction.en.vtt"), atomically: true, encoding: .utf8)
