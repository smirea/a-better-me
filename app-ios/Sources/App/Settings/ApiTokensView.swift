import Feedback
import SwiftUI

/// Settings > API Tokens: bot tokens for an agent, such as an AI coach, to read and manage workouts through the API.
struct ApiTokensView: View {
    @Environment(LocalStore.self) private var store
    @Environment(Toasts.self) private var toasts
    @Observe(ApiToken.all) private var tokens
    @State private var naming = false
    @State private var name = ""
    @State private var created: CreatedToken?

    private var apiURL: String { AppEnvironment.apiURL.appending(path: "api").absoluteString }

    var body: some View {
        Form {
            ThemedSection {
                LabeledContent("API", value: apiURL)
                    .font(AppFont.rowDetail)
                    .textSelection(.enabled)
            }
            ThemedSection(tokens.count == 1 ? "1 Token" : "\(tokens.count) Tokens") {
                ForEach(tokens) { token in
                    RowLabel(title: token.name, detail: "\(token.hint)… · Created \(token.createdAt.formatted(date: .abbreviated, time: .omitted))")
                        .swipeActions {
                            Button("Revoke", role: .destructive) { revoke(token) }
                        }
                }
                Button("New Token", systemImage: "plus") {
                    name = ""
                    naming = true
                }
            }
        }
        .themedList()
        .detailTitle("API Tokens")
        .alert("New Token", isPresented: $naming) {
            TextField("Name, e.g. Coach", text: $name)
            Button("Cancel", role: .cancel) {}
            Button("Create") {
                let made = ApiToken.make(name: name.trimmingCharacters(in: .whitespaces).isEmpty ? "Agent" : name)
                store.insert(made.row)
                created = CreatedToken(name: made.row.name, token: made.token, apiURL: apiURL)
            }
        } message: {
            Text("Name it after the agent that will use it.")
        }
        .sheet(item: $created) { CreatedTokenSheet(created: $0) }
        .feedback(self)
    }

    /// No question asked: agents lose access after the next sync, and the toast's Undo gives the same token back.
    private func revoke(_ token: ApiToken) {
        let point = store.delete(ApiToken.self, id: token.id)
        toasts.show("Revoked \(token.name)") { store.restore(point) }
    }
}

private struct CreatedToken: Identifiable {
    let name: String
    let token: String
    let apiURL: String

    var id: String { token }

    /// Everything an agent needs pasted into its instructions.
    var setup: String {
        """
        Connect to A Better Me over Streamable HTTP MCP at \(apiURL)/mcp.
        Use this private header for MCP or REST and keep it out of shared files.
        Authorization: Bearer \(token)
        Prefer this thread and its delegates, or the narrowest scope available. Only enable globally if I ask.
        GET \(apiURL) without the header for setup instructions. Verify MCP with getOverview.
        For REST, GET \(apiURL) with the header for the guide, current state and OpenAPI document.
        """
    }
}

private struct CreatedTokenSheet: View {
    @Environment(\.dismiss) private var dismiss
    let created: CreatedToken
    @State private var copied: String?

    var body: some View {
        NavigationStack {
            Form {
                ThemedSection {
                    Text(created.token)
                        .font(.system(.footnote, design: .monospaced))
                        .textSelection(.enabled)
                        .accessibilityIdentifier("api-token")
                }
                ThemedSection {
                    copyButton("Copy Token", value: created.token)
                    copyButton("Copy Setup for an Agent", value: created.setup)
                }
            }
            .themedList()
            .detailTitle(created.name)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) { Button(role: .confirm) { dismiss() } }
            }
        }
        .interactiveDismissDisabled()
        .feedback(self)
    }

    private func copyButton(_ title: String, value: String) -> some View {
        Button(copied == title ? "Copied" : title, systemImage: copied == title ? "checkmark" : "doc.on.doc") {
            UIPasteboard.general.string = value
            copied = title
        }
    }
}
