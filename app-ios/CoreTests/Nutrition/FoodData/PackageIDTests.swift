import Testing
@testable import Core

/// `shared/food/package-ids.json`, whose answers the server gives as well (`server/src/food/packageId.test.ts`).
struct PackageIDTests {
    private struct Cases: Decodable {
        struct Case: Decodable { let barcode: String, store: String?, id: String }
        let cases: [Case]
    }

    @Test func aPackageHasTheIDTheServerMakesToo() throws {
        for one in try sharedFood("package-ids.json", as: Cases.self).cases {
            #expect(try #require(ScannedBarcode(one.barcode)).productID(store: one.store) == one.id)
        }
    }
}
