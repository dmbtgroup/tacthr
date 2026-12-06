-- The public prices, edited by the system administrator.
CREATE TABLE "PriceBand" (
    "id" TEXT NOT NULL,
    "minStaff" INTEGER NOT NULL,
    "maxStaff" INTEGER,
    "tomanYearly" INTEGER NOT NULL,
    "tomanHalf" INTEGER NOT NULL,
    "tomanQuarter" INTEGER NOT NULL,
    "tomanMonth" INTEGER NOT NULL,
    "usdYearly" INTEGER NOT NULL,
    "usdHalf" INTEGER NOT NULL,
    "usdQuarter" INTEGER NOT NULL,
    "usdMonth" INTEGER NOT NULL,
    CONSTRAINT "PriceBand_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PriceSettings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "discount" INTEGER NOT NULL DEFAULT 30,
    CONSTRAINT "PriceSettings_pkey" PRIMARY KEY ("id")
);

-- Today's prices.
INSERT INTO "PriceSettings" ("id", "discount") VALUES (1, 30);
INSERT INTO "PriceBand" VALUES
  ('band_1', 1, 50, 25000000, 31000000, 40000000, 55000000, 490, 610, 780, 1080),
  ('band_2', 51, 100, 45000000, 56000000, 72000000, 99000000, 880, 1100, 1410, 1940),
  ('band_3', 101, 150, 65000000, 81000000, 104000000, 143000000, 1270, 1590, 2040, 2800),
  ('band_4', 151, 250, 95000000, 119000000, 152000000, 209000000, 1860, 2330, 2980, 4100),
  ('band_5', 251, NULL, 130000000, 163000000, 208000000, 286000000, 2550, 3190, 4080, 5610);
