import Foundation
import Testing
@testable import Core

struct SupplementDoseStepperTests {
    private func serving(_ quantity: Double, _ unit: String) -> Supplement.Serving {
        Supplement.Serving(quantity: quantity, unit: unit)
    }

    @Test func discreteWholeUnitServingsStepByWholeCountsThatScaleUpAtQuarterServing() {
        #expect(SupplementDoseStepper.step(for: serving(1, "softgel")) == 1)
        #expect(SupplementDoseStepper.step(for: serving(1, "Tablet")) == 1)
        #expect(SupplementDoseStepper.step(for: serving(2, "capsules")) == 1)
        #expect(SupplementDoseStepper.step(for: serving(2, "Veggie Capsules")) == 1)
        #expect(SupplementDoseStepper.step(for: serving(6, "capsules")) == 1)
        #expect(SupplementDoseStepper.step(for: serving(10, "drops")) == 2)
        #expect(SupplementDoseStepper.step(for: serving(20, "drops")) == 5)
        #expect(SupplementDoseStepper.step(for: serving(40, "drops")) == 10)
        #expect(SupplementDoseStepper.step(for: serving(100, "drops")) == 25)
        // A fractional pill serving is explicitly split, so it steps fractionally instead of locking to 1.
        #expect(SupplementDoseStepper.step(for: serving(0.5, "tablet")) == 0.1)
    }

    @Test func scoopAndHouseholdServingsStepByHalfAServing() {
        #expect(SupplementDoseStepper.step(for: serving(1, "scoop")) == 0.5)
        #expect(SupplementDoseStepper.step(for: serving(1, "scoop (5 g)")) == 0.5)
        #expect(SupplementDoseStepper.step(for: serving(0.5, "scoop")) == 0.25)
        #expect(SupplementDoseStepper.step(for: serving(2, "scoops")) == 1)
        #expect(SupplementDoseStepper.step(for: serving(1, "tbsp")) == 0.5)
        #expect(SupplementDoseStepper.step(for: serving(1, "dropper")) == 0.5)
    }

    @Test func massVolumeAndPotencyServingsStepOnTheQuarterServingLadderAtTwoDecimalPrecision() {
        #expect(SupplementDoseStepper.step(for: serving(1, "mg")) == 0.25)
        #expect(SupplementDoseStepper.step(for: serving(1, "ml")) == 0.25)
        #expect(SupplementDoseStepper.step(for: serving(0.5, "ml")) == 0.1)
        #expect(SupplementDoseStepper.step(for: serving(0.3, "mg")) == 0.05)
        #expect(SupplementDoseStepper.step(for: serving(0.1, "mg")) == 0.02)
        #expect(SupplementDoseStepper.step(for: serving(0.02, "mg")) == 0.01)
        #expect(SupplementDoseStepper.step(for: serving(5, "g")) == 1)
        #expect(SupplementDoseStepper.step(for: serving(10, "g")) == 2.5)
        #expect(SupplementDoseStepper.step(for: serving(20, "g")) == 5)
        #expect(SupplementDoseStepper.step(for: serving(100, "mg")) == 25)
        #expect(SupplementDoseStepper.step(for: serving(500, "mg")) == 100)
        #expect(SupplementDoseStepper.step(for: serving(1000, "mcg")) == 250)
        #expect(SupplementDoseStepper.step(for: serving(5000, "IU")) == 1000)
        #expect(SupplementDoseStepper.step(for: serving(100, "million CFU")) == 25)
    }

    @Test func steppingSnapsOffGridDosesWithoutFloatDriftAndStopsAtThePositiveFloor() {
        let mg = serving(1, "mg")
        #expect(SupplementDoseStepper.stepped(from: 2.4, up: false, serving: mg) == 2.25)
        #expect(SupplementDoseStepper.stepped(from: 2.4, up: true, serving: mg) == 2.5)
        #expect(SupplementDoseStepper.stepped(from: 0.75, up: false, serving: mg) == 0.5)
        #expect(SupplementDoseStepper.stepped(from: 0.75, up: true, serving: mg) == 1)

        let ml = serving(1, "ml")
        #expect(SupplementDoseStepper.stepped(from: 0.5, up: false, serving: ml) == 0.25)
        #expect(SupplementDoseStepper.stepped(from: 0.25, up: false, serving: ml) == nil)
        #expect(SupplementDoseStepper.stepped(from: 0.5, up: true, serving: ml) == 0.75)

        // Binary-float pitfall: 0.2 + 0.1 = 0.30000000000000004 and 0.3 / 0.1 = 2.9999999999999996.
        let halfMl = serving(0.5, "ml")
        let pointThree = SupplementDoseStepper.stepped(from: 0.2, up: true, serving: halfMl)
        #expect(pointThree == 0.3)
        #expect(pointThree.map(NumberText.plain) == "0.3")
        #expect(SupplementDoseStepper.stepped(from: 0.3, up: true, serving: halfMl) == 0.4)
        #expect(SupplementDoseStepper.stepped(from: 0.3, up: false, serving: halfMl) == 0.2)

        let capsules = serving(6, "capsules")
        #expect(SupplementDoseStepper.stepped(from: 6, up: false, serving: capsules) == 5)
        #expect(SupplementDoseStepper.stepped(from: 6, up: true, serving: capsules) == 7)
        #expect(SupplementDoseStepper.stepped(from: 1, up: false, serving: capsules) == nil)
        #expect(SupplementDoseStepper.stepped(from: 0.5, up: false, serving: capsules) == nil)
        #expect(SupplementDoseStepper.stepped(from: 0.5, up: true, serving: capsules) == 1)

        // Blank, zero, or negative inputs cannot step down, and step up to one increment; huge values never trap.
        #expect(SupplementDoseStepper.stepped(from: nil, up: false, serving: capsules) == nil)
        #expect(SupplementDoseStepper.stepped(from: nil, up: true, serving: capsules) == 1)
        #expect(SupplementDoseStepper.stepped(from: 0, up: false, serving: mg) == nil)
        #expect(SupplementDoseStepper.stepped(from: 0, up: true, serving: mg) == 0.25)
        #expect(SupplementDoseStepper.stepped(from: .infinity, up: true, serving: capsules) == 1)
        #expect(SupplementDoseStepper.stepped(from: 1e308, up: true, serving: mg) == nil)
    }

    @Test func unitInflectionMatchesSingularAndPluralQuantitiesWhileLeavingAbbreviationsAlone() {
        #expect(SupplementFormat.amount(serving(2, "capsules"), count: 0.5) == "1 capsule")
        #expect(SupplementFormat.amount(serving(2, "Veggie Capsules"), count: 0.5) == "1 Veggie Capsule")
        #expect(SupplementFormat.amount(serving(1, "softgel"), count: 2) == "2 softgels")
        #expect(SupplementFormat.amount(serving(2, "gummies"), count: 0.5) == "1 gummy")
        #expect(SupplementFormat.amount(serving(2, "pouches"), count: 0.5) == "1 pouch")
        #expect(SupplementFormat.amount(serving(1, "scoop"), count: 0.5) == "0.5 scoop")
        #expect(SupplementFormat.amount(serving(1, "scoop"), count: 1.5) == "1.5 scoops")
        #expect(SupplementFormat.amount(serving(1, "mg"), count: 2.4) == "2.4 mg")
        #expect(SupplementFormat.amount(serving(100, "million CFU"), count: 1) == "100 million CFU")
        #expect(SupplementFormat.amount(serving(1, "glass"), count: 1) == "1 glass")
    }
}
