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

    @Test func aPackageReadFromAPhotoIsSavedUnderTheIDTheServerGaveIt() throws {
        for one in try sharedFood("package-ids.json", as: Cases.self).cases {
            var found = food("Corn chips", kind: .product, brand: "Late July", [.energy: 100])
            found.product = FoodProduct(id: one.id, of: found.food.id, name: "Corn chips")
            found.product?.store = one.store
            #expect(FoodDraft().reading(FoodAnswer(found)).valid?.newFood().product?.id == one.id)
        }
    }
}
