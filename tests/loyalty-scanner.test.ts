import { describe, expect, it } from "vitest";
import {
  detectLoyaltyProgramFromCode,
  formatCardNumberForDisplay,
  isValidEan13CheckDigit,
  maskCardNumber,
  mergeWalletCardsIntoActiveLoyaltyPrograms,
  renderCardBarcodeSvg,
} from "@/lib/loyalty-scanner";

describe("Loyalty Card Scanner & Wallet Utilities", () => {
  it("auto-detects South African supermarket reward programs from prefixes and QR tokens", () => {
    const pnp = detectLoyaltyProgramFromCode("6007821940284821", "CODE_128");
    expect(pnp.programSlug).toBe("smart-shopper");
    expect(pnp.confidence).toBe("high");

    const xtra = detectLoyaltyProgramFromCode("6009880451209", "EAN_13");
    expect(xtra.programSlug).toBe("xtra-savings");

    const woolies = detectLoyaltyProgramFromCode("6004009188231104");
    expect(woolies.programSlug).toBe("wrewards");

    const spar = detectLoyaltyProgramFromCode("6009601844290");
    expect(spar.programSlug).toBe("spar-rewards");

    const boxer = detectLoyaltyProgramFromCode("6009705521903318");
    expect(boxer.programSlug).toBe("b-rewards");

    const qrCheckers = detectLoyaltyProgramFromCode(
      "https://xtrasavings.checkers.co.za/card/992011223344",
      "QR_CODE"
    );
    expect(qrCheckers.programSlug).toBe("xtra-savings");
    expect(qrCheckers.barcodeFormat).toBe("QR_CODE");

    const unknown = detectLoyaltyProgramFromCode("334455667788");
    expect(unknown.programSlug).toBe("custom");
  });

  it("formats and masks card numbers cleanly for display and privacy", () => {
    expect(formatCardNumberForDisplay("6007-8212-3456-4821")).toBe(
      "6007 8212 3456 4821"
    );
    expect(formatCardNumberForDisplay("0825554821")).toBe("082 555 4821");
    expect(maskCardNumber("6007821234564821")).toBe("•••• •••• •••• 4821");
  });

  it("renders crisp Till Mode SVG barcodes and gracefully handles arbitrary 13-digit numbers", () => {
    // Compute a valid EAN-13: 600988045120 -> check digit 3
    expect(isValidEan13CheckDigit("6009880451203")).toBe(true);
    const validEan = renderCardBarcodeSvg("6009880451203", "EAN_13");
    expect(validEan.svg).toContain("<svg");
    expect(validEan.renderedAs).toBe("1d");

    // Arbitrary 13 digits with non-matching check digit falls back cleanly to Code128
    const fallbackCode128 = renderCardBarcodeSvg("6009880451209", "EAN_13");
    expect(fallbackCode128.svg).toContain("<svg");
    expect(fallbackCode128.renderedAs).toBe("1d");

    // QR display override
    const qrRender = renderCardBarcodeSvg(
      "6007821234564821",
      "CODE_128",
      "qr"
    );
    expect(qrRender.svg).toContain("<svg");
    expect(qrRender.renderedAs).toBe("qr");
  });

  it("syncs saved wallet cards with active loyalty pricing flags", () => {
    const synced = mergeWalletCardsIntoActiveLoyaltyPrograms(
      [
        { programSlug: "mcard", isActiveForPricing: true },
        { programSlug: "smart-shopper", isActiveForPricing: false },
      ],
      ["Smart Shopper", "Xtra Savings"]
    );

    // mCard turned ON because wallet card is active; Smart Shopper turned OFF because wallet card is inactive; Xtra Savings preserved
    expect(synced).toContain("mCard");
    expect(synced).toContain("Xtra Savings");
    expect(synced).not.toContain("Smart Shopper");
  });
});
