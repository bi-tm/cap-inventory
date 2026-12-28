import { Request, ApplicationService } from "@sap/cds";
import cds from "@sap/cds";
import api_whse_physinvtryitem_2, {
  WhsePhysicalInventoryItem,
} from "../@cds-models/api_whse_physinvtryitem_2";
import api_whse_physstockprod, {
  WarehousePhysicalStockProduct,
} from "#cds-models/api_whse_physstockprod";
import api_warehouse_order_task_2, {
  WarehouseOrder,
} from "#cds-models/api_warehouse_order_task_2";
import api_whse_storage_bin_2, {
  WarehouseStorageBin,
} from "#cds-models/api_whse_storage_bin_2";
import api_handlingunit_0001, {
  HandlingUnit,
} from "#cds-models/api_handlingunit_0001";

import getParams, { Params } from "../lib/params";
import { ZewvaUiPiCount, ZewvaUiPiCountItm } from "#cds-models/inventory1";
import { socksProxyHostAndPort } from "@sap-cloud-sdk/connectivity/internal";

export default class PiDocument {
  private params!: Params;
  private api_inventory!: cds.CdsFunctions<typeof api_whse_physinvtryitem_2> &
    cds.Service;
  private api_stock!: cds.CdsFunctions<typeof api_whse_physstockprod> &
    cds.Service;
  private api_warehouse_order_task!: cds.CdsFunctions<
    typeof api_warehouse_order_task_2
  > &
    cds.Service;
  private api_storage_bin!: cds.CdsFunctions<typeof api_whse_storage_bin_2> &
    cds.Service;
  private api_handlingunit!: cds.CdsFunctions<typeof api_handlingunit_0001> &
    cds.Service;
  private LOG = cds.log("piDocument");

  async register(service: ApplicationService) {
    const { PiDocument } = service.entities;
    this.params = await getParams();
    this.api_inventory = await cds.connect.to(api_whse_physinvtryitem_2);
    this.api_stock = await cds.connect.to(api_whse_physstockprod);
    this.api_warehouse_order_task = await cds.connect.to(
      api_warehouse_order_task_2,
    );
    this.api_storage_bin = await cds.connect.to(api_whse_storage_bin_2);
    this.api_handlingunit = await cds.connect.to(api_handlingunit_0001);

    service.on("READ", PiDocument, this.readDocuments.bind(this));
    service.on("StartCounting", PiDocument, this.startCounting.bind(this));
  }

  async readDocuments(req: Request) {
    const { warehouse, CONST } = this.params;
    const docs = await this.api_inventory.run(
      SELECT.from(WhsePhysicalInventoryItem)
        .columns(
          "EWMWarehouse",
          "PhysicalInventoryDocNumber",
          "PhysicalInventoryDocYear",
          "PhysicalInventoryItemNumber",
          "PhysicalInventoryDocumentType",
          "WarehouseOrder",
          "EWMStorageType",
          "PhysicalInventoryStatusText",
          "EWMPhysInvtryReason",
          "EWMStockType",
          "PhysicalInventoryArea",
          "EWMStorageBin",
        )
        .where({
          PhysicalInventoryStatusText: CONST.StatusActi,
          EWMWarehouse: warehouse,
        })
        .limit(50),
    );

    const huCount = await this.getHuCount(docs.map((d) => d.EWMStorageBin!));
    const orders = await this.getOrders(docs.map((d) => d.WarehouseOrder!));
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

  private async getHuCount(
    storageBins: string[],
  ): Promise<Map<string, number>> {
    const huCount = new Map<string, number>();
    if (storageBins.length > 0) {
      const { warehouse } = this.params;
      const handlingunits = await this.api_stock.run(
        SELECT.from(WarehousePhysicalStockProduct)
          .columns("EWMStorageBin", "HandlingUnitNumber")
          .where({
            EWMWarehouse: warehouse,
            EWMStorageBin: {
              in: storageBins,
            },
          }),
      );
      for (const hu of handlingunits) {
        const count = huCount.get(hu.EWMStorageBin!) ?? 0;
        huCount.set(hu.EWMStorageBin!, count + 1);
      }
    }
    return huCount;
  }

  private async getOrders(
    ordersNo: string[],
  ): Promise<{ WarehouseOrder?: string; ExecutingResource?: string }[]> {
    const { warehouse } = this.params;
    return await this.api_warehouse_order_task.run(
      SELECT.from(WarehouseOrder)
        .columns("WarehouseOrder", "ExecutingResource")
        .where({
          EWMWarehouse: warehouse,
          WarehouseOrder: {
            in: ordersNo,
          },
        }),
    );
  }

  // 	App:     /odata/v4/v0001/PiDocument/com.sap.gateway.srvd_a2x.zew_ui_pi.v0001.StartCounting
  async startCounting(req: Request) {
    const { warehouse, CONST } = this.params;
    const { Scan } = req.data as { Scan: string };
    console.debug("Action startCounting scan=", Scan);

    let result: ZewvaUiPiCount | undefined;

    const piDocs = await this.find_pi_doc(Scan);
    if (piDocs.length > 0) {
      const piDoc = piDocs[0];
      const items = await this.buildItems(piDoc?.EWMStorageBin!);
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

  async buildItems(EWMStorageBin: string): Promise<ZewvaUiPiCountItm[]> {
    const { warehouse, CONST } = this.params;
    const stock = await this.api_stock.run(
      SELECT.from(WarehousePhysicalStockProduct)
        .columns(
          "HandlingUnitNumber",
          "Product",
          "Batch",
          "EWMHghstLvlHandlingUnitNumber",
          "EWMStockType",
          "EWMStockQuantityInBaseUnit",
          "EWMStockQuantityBaseUnit",
        )
        .where({
          EWMWarehouse: warehouse,
          EWMStorageBin: EWMStorageBin,
        }),
    );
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

  async find_pi_doc(scan: string): Promise<WhsePhysicalInventoryItem[]> {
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
        storageBin = await this.readStorageBin({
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
        handlingUnit = await this.readHandlingUnit({
          warehouse: warehouse,
          huident: huident,
        });
      }

      if (storageBin || handlingUnit) {
        // read inventory document by storage bin
        return this.api_inventory.run(
          SELECT.from(WhsePhysicalInventoryItem).where({
            EWMWarehouse: warehouse,
            EWMStorageBin:
              storageBin?.EWMStorageBin ?? handlingUnit?.StorageBin,
          }),
        );
      }

      // check if scan matches the pattern for a physical inventory document
      const piDocumentKey = this.splitDocumentKey(scan_upper);
      this.LOG.info(
        `scanned string is inventory document key: ${JSON.stringify(piDocumentKey)}`,
      );

      // read inventory document by key
      if (piDocumentKey.itemNumber) {
        return this.api_inventory.run(
          SELECT.from(WhsePhysicalInventoryItem).where({
            EWMWarehouse: warehouse,
            PhysicalInventoryDocYear: piDocumentKey.year,
            PhysicalInventoryDocNumber: piDocumentKey.documentNumber,
            PhysicalInventoryItemNumber: piDocumentKey.itemNumber,
          }),
        );
      } else {
        return this.api_inventory.run(
          SELECT.from(WhsePhysicalInventoryItem).where({
            EWMWarehouse: warehouse,
            PhysicalInventoryDocYear: piDocumentKey.year,
            PhysicalInventoryDocNumber: piDocumentKey.documentNumber,
          }),
        );
      }
    } catch (error) {
      this.LOG.error(`Error reading inventory document: ${error}`);
      return [];
    }
  }

  splitDocumentKey(scan: string): {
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

  async readStorageBin(key: {
    warehouse: string;
    storageBin: string;
  }): Promise<WarehouseStorageBin | undefined> {
    try {
      this.LOG.info(`Reading storage bin: ${key.storageBin}`);
      const storage_bin = await this.api_storage_bin.run(
        SELECT.one(WarehouseStorageBin)
          .where({
            EWMWarehouse: key.warehouse,
            EWMStorageBin: key.storageBin,
          })
          .columns("EWMStorageBin"),
      );
      if (storage_bin) {
        this.LOG.info(`Storage bin found`);
        return storage_bin;
      } else {
        this.LOG.info(`Storage bin not found`);
        return undefined;
      }
    } catch (error) {
      this.LOG.info(`Storage bin not found`);
      return undefined;
    }
  }

  async readHandlingUnit(key: {
    warehouse: string;
    huident: string;
  }): Promise<HandlingUnit | undefined> {
    try {
      this.LOG.info(`Reading handling unit: ${key.huident}`);
      const handling_units = await this.api_handlingunit.run(
        SELECT.from(HandlingUnit)
          .where({
            EWMWarehouse: key.warehouse,
            HandlingUnitNumber: key.huident,
            EWMHandlingUnitIsInStock: true,
          })
          .columns(
            "HandlingUnitExternalID",
            "StorageBin",
            "HighestLevelHandlingUnitNumber",
          ),
      );
      if (handling_units.length) {
        this.LOG.info(
          `Handling unit found at bin ${handling_units[0].StorageBin}`,
        );
        return handling_units[0];
      } else {
        this.LOG.info(`Handling unit not found`);
        return undefined;
      }
    } catch (error) {
      this.LOG.info(`Handling unit not found`);
      return undefined;
    }
  }
}
