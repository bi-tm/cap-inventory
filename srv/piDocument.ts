import { Request, ApplicationService } from "@sap/cds";
import cds from "@sap/cds";
import { WhsePhysicalInventoryItem } from "../@cds-models/api_whse_physinvtryitem_2";
import { WarehouseStorageBin } from "#cds-models/api_whse_storage_bin_2";
import { HandlingUnit } from "#cds-models/api_handlingunit_0001";

import getParams, { Params } from "../lib/params";
import { ZewvaUiPiCount, ZewvaUiPiCountItm } from "#cds-models/inventory1";
import ODataClient from "./odataClient";

export default class PiDocument {
  private params!: Params;
  private odataClient = ODataClient.getInstance();
  private LOG = cds.log("piDocument");

  async register(service: ApplicationService) {
    const { PiDocument } = service.entities;
    this.params = await getParams();

    service.on("READ", PiDocument, this.readDocuments.bind(this));
    service.on("StartCounting", PiDocument, this.startCounting.bind(this));
    service.on("SaveCounting", PiDocument, this.saveCounting.bind(this));
    service.on("Unassign", PiDocument, this.unassign.bind(this));
  }

  /**
   * reads open physical inventory documents.
   * @param req The incoming request object containing query parameters and other request data.
   */
  async readDocuments(req: Request) {
    const docs = await this.odataClient.readPiDocs();
    const huCount = await this.getHuCount(docs.map((d) => d.EWMStorageBin!));
    const orders = await this.odataClient.readWarehouseOrders(
      docs.map((d) => d.WarehouseOrder!),
    );
    req.reply(
      docs.map((doc) => ({
        doc_year: doc.PhysicalInventoryDocYear,
        doc_number: doc.PhysicalInventoryDocNumber,
        item_no: doc.PhysicalInventoryItemNumber,
        who: doc.WarehouseOrder,
        doc_type: doc.PhysicalInventoryDocumentType,
        doc_status: doc.PhysicalInventoryStatusText,
        reason: doc.EWMPhysInvtryReason,
        reason_txt: "",
        lgtyp: doc.EWMStorageType,
        lgber: doc.PhysicalInventoryArea,
        lgpla: doc.EWMStorageBin,
        count_of_hu: huCount.get(doc.EWMStorageBin!) ?? 0,
        assigned: !!orders.find((o) => o.WarehouseOrder === doc.WarehouseOrder)
          ?.ExecutingResource,
      })),
    );
  }

  /**
   * get count of handling units for each storage bin.
   * @param storageBins
   * @returns A map with key = storage bin and value = count of handling units
   */
  private async getHuCount(
    storageBins: string[],
  ): Promise<Map<string, number>> {
    const huCount = new Map<string, number>();
    if (storageBins.length > 0) {
      const { warehouse } = this.params;
      const handlingunits =
        await this.odataClient.readHandlingUnits(storageBins);
      for (const hu of handlingunits) {
        const count = huCount.get(hu.EWMStorageBin!) ?? 0;
        huCount.set(hu.EWMStorageBin!, count + 1);
      }
    }
    return huCount;
  }

  /**
   * Starts the counting process for a physical inventory document based on the scanned input.
   * @param req The incoming request object containing query parameters and other request data.
   * @returns items which have to be counted
   */
  // 	App:     /odata/v4/v0001/PiDocument/com.sap.gateway.srvd_a2x.zew_ui_pi.v0001.StartCounting
  async startCounting(req: Request) {
    const { warehouse, CONST } = this.params;
    const { Scan } = req.data as { Scan: string };
    console.debug("Action startCounting scan=", Scan);

    let result: ZewvaUiPiCount | undefined;

    const piDocs = await this.find_pi_doc(Scan);
    if (piDocs.length > 0) {
      const piDoc = piDocs[0];
      const items = await this.buildItems(piDoc.EWMStorageBin!);
      await this.odataClient.assignOrderToResource(piDoc.WarehouseOrder!);
      result = {
        doc_year: piDoc?.PhysicalInventoryDocYear,
        doc_number: piDoc?.PhysicalInventoryDocNumber,
        item_no: piDoc?.PhysicalInventoryItemNumber,
        isBulk: false,
        lgpla: piDoc?.EWMStorageBin,
        items: items,
      };
    }
    req.reply(result);
  }
  async saveCounting() {}

  async unassign() {}

  /**
   * reads stock at storage bins and builds items for the physical inventory count.
   * @param EWMStorageBin
   * @returns
   */
  private async buildItems(
    EWMStorageBin: string,
  ): Promise<ZewvaUiPiCountItm[]> {
    const stock = await this.odataClient.readWarehouseStock(EWMStorageBin);
    return stock.map((s) => ({
      huident: s.HandlingUnitNumber,
      matnr: s.Product,
      charg: s.Batch,
      huTop: s.EWMHghstLvlHandlingUnitNumber,
      maktx: `Material ${s.Product}`,
      cat: s.EWMStockType,
      catText: `Bestandsart ${s.EWMStockType}`,
      stockQuantity: s.EWMStockQuantityInBaseUnit,
      entered_quantity: 0,
      entered_unit: s.EWMStockQuantityBaseUnit,
    }));
  }

  /**
   * find inventory documents based on the scanned input.
   * 1. Check if the scan corresponds to a storage bin, and read the inventory documents for that bin.
   * 2. Check if the scan corresponds to a handling unit, and read the inventory documents for the bin of handling unit.
   * 3. If neither, treat the scan as a physical inventory document key.
   * @param scan
   * @returns
   */
  private async find_pi_doc(
    scan: string,
  ): Promise<WhsePhysicalInventoryItem[]> {
    try {
      const { warehouse, CONST } = this.params;
      let result: WhsePhysicalInventoryItem[] = [];

      const scan_upper = scan.trim().toUpperCase();
      if (scan_upper.length === 0) {
        return result;
      }
      this.LOG.info(`scan: ${scan_upper}`);

      // check if scan is a storage bin
      let storageBin: WarehouseStorageBin | undefined;
      if (scan_upper.length <= 18) {
        storageBin = await this.odataClient.readStorageBin({
          warehouse: warehouse,
          storageBin: scan_upper,
        });
      }

      // check if scan is a handling unit
      let handlingUnit: HandlingUnit | undefined;
      if (!storageBin && scan_upper.length <= 20) {
        const huident = scan_upper.match(/^\d+$/)
          ? scan_upper.padStart(20, "0")
          : scan_upper;
        handlingUnit = await this.odataClient.readHandlingUnit({
          warehouse: warehouse,
          huident: huident,
        });
      }

      if (storageBin || handlingUnit) {
        // read inventory document by storage bin
        return this.odataClient.readPiDocsByStorageBin(
          storageBin?.EWMStorageBin ?? handlingUnit?.StorageBin!,
        );
      }

      // check if scan matches the pattern for a physical inventory document
      const piDocumentKey = this.splitDocumentKey(scan_upper);
      this.LOG.info(
        `scanned string is inventory document key: ${JSON.stringify(piDocumentKey)}`,
      );

      // read inventory document by key
      return this.odataClient.readPiDocsByKey(piDocumentKey);
    } catch (error) {
      this.LOG.error(`Error reading inventory document: ${error}`);
      return [];
    }
  }

  /**
   * Splits a scanned string into its components representing a physical inventory document key.
   * The scanned string can be in the format "YYYY-DOCUMENT-ITEM", "DOCUMENT-ITEM", or just "DOCUMENT".
   * @param scan The scanned string representing a physical inventory document key.
   * @returns An object containing the parsed year, document number, and optionally the item number.
   */
  private splitDocumentKey(scan: string): {
    year: string;
    documentNumber: string;
    itemNumber: string | undefined;
  } {
    const matchComplete = scan.match(/^(\d{4})-(\d{1,20})-(\d{1,6})$/);
    if (matchComplete?.length === 4) {
      return {
        year: matchComplete[1],
        documentNumber: matchComplete[2].padStart(20, "0"),
        itemNumber: matchComplete[3],
      };
    } else {
      const matchPartial = scan.match(/^(\d{1,20})-(\d{1,6})$/);
      if (matchPartial?.length === 3) {
        return {
          year: new Date().getFullYear().toString(),
          documentNumber: matchPartial[1].padStart(20, "0"),
          itemNumber: matchPartial[2],
        };
      } else {
        return {
          year: new Date().getFullYear().toString(),
          documentNumber: scan.padStart(20, "0"),
          itemNumber: undefined,
        };
      }
    }
  }
}
