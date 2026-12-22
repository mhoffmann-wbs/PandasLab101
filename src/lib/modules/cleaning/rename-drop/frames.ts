// The expressions the module's step players show. crosscheck.test.ts checks each against pandas.

export default {
	tidy: String.raw`earth_manifest.rename(columns={"Shipment No": "shipment_no", "Item": "item", "Qty": "qty"}).drop(columns=["Notes"])`
};
