import WidgetKit
import SwiftUI

// ============================================================================
// Yello! — Minimalist iOS Home Screen Widget (WidgetKit / SwiftUI)
// Same 300:220 canvas proportions as the in-app drawing pad.
// Displays ONLY the latest doodle plus a neat subtle author tag.
// Reads JSON snapshot stored in App Group: "group.com.yel.yello"
// ============================================================================

struct DoodlePoint: Codable {
    let x: CGFloat
    let y: CGFloat
}

struct DoodleStrokeData: Codable {
    let color: String
    let width: CGFloat
    let points: [DoodlePoint]
}

struct YelloSnapshot: Codable {
    let itemId: String
    let authorName: String
    let paperColor: String
    let strokes: [DoodleStrokeData]
    let updatedAt: String
}

struct YelloEntry: TimelineEntry {
    let date: Date
    let snapshot: YelloSnapshot?
}

struct YelloProvider: TimelineProvider {
    private let suiteName = "group.com.yel.yello"
    private let snapshotKey = "@yello/latest_widget_snapshot"

    func placeholder(in context: Context) -> YelloEntry {
        YelloEntry(date: Date(), snapshot: nil)
    }

    func getSnapshot(in context: Context, completion: @escaping (YelloEntry) -> Void) {
        completion(YelloEntry(date: Date(), snapshot: loadSnapshot()))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<YelloEntry>) -> Void) {
        let entry = YelloEntry(date: Date(), snapshot: loadSnapshot())
        let nextRefresh = Calendar.current.date(byAdding: .minute, value: 15, to: Date()) ?? Date()
        completion(Timeline(entries: [entry], policy: .after(nextRefresh)))
    }

    private func loadSnapshot() -> YelloSnapshot? {
        guard
            let defaults = UserDefaults(suiteName: suiteName),
            let raw = defaults.string(forKey: snapshotKey),
            let data = raw.data(using: .utf8),
            let decoded = try? JSONDecoder().decode(YelloSnapshot.self, from: data)
        else {
            return nil
        }
        return decoded
    }
}

struct YelloWidgetView: View {
    var entry: YelloProvider.Entry

    var body: some View {
        let paperHex = entry.snapshot?.paperColor ?? "#FFF7CC"

        VStack(spacing: 8) {
            ZStack {
                RoundedRectangle(cornerRadius: 14)
                    .fill(Color.white.opacity(0.5))
                    .overlay(
                        RoundedRectangle(cornerRadius: 14)
                            .stroke(Color(hex: "#E2D5B8").opacity(0.65), lineWidth: 1)
                    )

                if let strokes = entry.snapshot?.strokes, !strokes.isEmpty {
                    GeometryReader { geo in
                        let scaleX = geo.size.width / 300.0
                        let scaleY = geo.size.height / 220.0
                        let scale = min(scaleX, scaleY)
                        let offsetX = (geo.size.width - 300.0 * scale) / 2.0
                        let offsetY = (geo.size.height - 220.0 * scale) / 2.0

                        ZStack {
                            ForEach(0..<strokes.count, id: \.self) { idx in
                                let stroke = strokes[idx]
                                Path { path in
                                    guard let first = stroke.points.first else { return }
                                    path.move(
                                        to: CGPoint(
                                            x: offsetX + first.x * scale,
                                            y: offsetY + first.y * scale
                                        )
                                    )
                                    for pt in stroke.points.dropFirst() {
                                        path.addLine(
                                            to: CGPoint(
                                                x: offsetX + pt.x * scale,
                                                y: offsetY + pt.y * scale
                                            )
                                        )
                                    }
                                }
                                .stroke(
                                    Color(hex: stroke.color),
                                    style: StrokeStyle(
                                        lineWidth: max(1.5, stroke.width * scale),
                                        lineCap: .round,
                                        lineJoin: .round
                                    )
                                )
                            }
                        }
                    }
                    .padding(4)
                } else {
                    Text("Draw a doodle in Yello!")
                        .font(.system(size: 12, weight: .medium, design: .rounded))
                        .foregroundColor(Color(hex: "#665C4E"))
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)

            HStack {
                Text(entry.snapshot != nil ? "From \(entry.snapshot!.authorName)" : "Waiting for a doodle")
                    .font(.system(size: 10, weight: .semibold, design: .rounded))
                    .foregroundColor(Color(hex: "#665C4E"))
                Spacer()
                Text("Yello!")
                    .font(.system(size: 10, weight: .bold, design: .rounded))
                    .foregroundColor(Color(hex: "#26211A"))
            }
            .padding(.horizontal, 2)
        }
        .padding(12)
        .containerBackground(Color(hex: paperHex), for: .widget)
    }
}

@main
struct YelloWidget: Widget {
    let kind: String = "YelloWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: YelloProvider()) { entry in
            YelloWidgetView(entry: entry)
        }
        .configurationDisplayName("Yello! Doodle")
        .description("Displays your partner's latest doodle right on your home screen.")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}

extension Color {
    init(hex: String) {
        let cleaned = hex.trimmingCharacters(in: CharacterSet.alphanumerics.inverted)
        var int: UInt64 = 0
        Scanner(string: cleaned).scanHexInt64(&int)
        let r = Double((int >> 16) & 0xFF) / 255.0
        let g = Double((int >> 8) & 0xFF) / 255.0
        let b = Double(int & 0xFF) / 255.0
        self.init(.sRGB, red: r, green: g, blue: b, opacity: 1)
    }
}
