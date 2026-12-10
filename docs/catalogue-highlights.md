# Catalogue highlights — checked 8 December 2026

The homepage uses a manually curated list in `src/lib/verified-offers.ts`, not a live feed. It does not update database prices or product comparisons. Current offers can be added as whole bundles to the trolley and store checklist, with expiry and region checked by the checkout API. Highlights disappear after their inclusive end date in South African time. Where the source gives only an expiry, the start is the date checked, not a claimed promotion start. Recheck sources frequently. Region assignment does not imply every branch participates.

Sources and qualifications:
- [Pick n Pay](https://www.pnp.co.za/catalogues) lists Gauteng flyers. Its [breakfast offer](https://www.pnp.co.za/pnp-large-eggs-6-pack/p/000000000000118676_EA) lists three products and Smart Shopper for online orders. Confirm delivery area and availability.
- [SPAR Gauteng](https://www.spar.co.za/Specials-2026/Gauteng/SPAR-Fairlands-Gauteng) lists both multibuys, 7–27 December. The source displays a Rewards icon; whether it applies to these specific offers is unclear, so shoppers are asked to check.
- [Woolworths Gauteng PDF](https://www.woolworths.co.za/images/elasticera/New_Site/Food/TDD%20GP.pdf) verifies the two Gauteng wok combinations. The separate [Cape PDF](https://www.woolworths.co.za/images/elasticera/New_Site/Food/TDD%20WC.pdf) covers the Cape offer.
- Boxer combo prices from third-party listings have been withheld until verified against an original retailer source.
- [Shoprite](https://www.shoprite.co.za/product/coca-cola-original-taste-less-sugar-soft-drink-2l-10136669EA) displayed the multibuy online through 27 December, but branch-specific availability and loyalty terms are unconfirmed.
- Makro chicken pricing from a third-party listing has been withheld until verified against an original retailer source.
- [Game More 4 Less](https://www.game.co.za/event/more4less) advertises the oats multibuy until 31 January and says no loyalty card is required. [Guzzle](https://www.guzzle.co.za/specials/catalogue/105450/game) identifies the catalogue period as ending 31 January 2027.
- [Checkers Gauteng](https://www.allcatalogues.co.za/catalogues/checkers/288751) is linked as a dated catalogue. Its dates differ from other sources, so the link expires conservatively on 26 December. Online prices were inconsistent between requests and no Checkers combo is asserted.

Coverage is incomplete, especially for Checkers. Existing seeded prices, generated histories and scraper fallback fixtures are not evidence of live prices. The comparison grid and legacy database prices are suppressed; a production-grade refresh requires verified regional data and conditional-bundle and loyalty modeling. Do not run the scraper as a live refresh without fixing its synthetic fallback and assumed end dates.
