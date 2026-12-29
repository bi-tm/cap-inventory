import cds from "@sap/cds";
import api_whse_physinvtryitem_2, {
  WhsePhysicalInventoryItem,
} from "../@cds-models/api_whse_physinvtryitem_2";
import api_whse_physstockprod, {
  WarehousePhysicalStockProduct,
  WarehousePhysicalStockProducts,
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
import { key } from "#cds-models/_";

export type HuType = {
  HandlingUnitNumber: string;
  EWMStorageBin: string;
}[];

export type PiDocumentKey = {
  year: string;
  documentNumber: string;
  itemNumber?: string;
};

const ASSIGN_WAREHOUSE_ORDER = "SAP__self.AssignWarehouseOrder";

export default class ODataClient {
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
  private params!: Params;

  private static instance: ODataClient | null = null;
  public static getInstance(): ODataClient {
    if (ODataClient.instance === null) {
      ODataClient.instance = new ODataClient();
    }
    return ODataClient.instance;
  }

  private constructor() {
    this.init().catch((err) => {
      this.LOG.error("Failed to initialize ODataClient:", err);
    });
  }

  private async init() {
    this.api_inventory = await cds.connect.to(api_whse_physinvtryitem_2);
    this.api_stock = await cds.connect.to(api_whse_physstockprod);
    this.api_warehouse_order_task = await cds.connect.to(
      api_warehouse_order_task_2,
    );
    this.api_storage_bin = await cds.connect.to(api_whse_storage_bin_2);
    this.api_handlingunit = await cds.connect.to(api_handlingunit_0001);
    this.params = await getParams();
  }

  public async readPiDocs(): Promise<WhsePhysicalInventoryItem[]> {
    const { warehouse, CONST } = this.params;
    return this.api_inventory.run(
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
  }

  public async readHandlingUnits(storageBins: string[]): Promise<HuType> {
    const { warehouse } = this.params;
    if (storageBins.length === 0) {
      return [];
    }
    const hus = await this.api_handlingunit.run(
      SELECT.from(HandlingUnit)
        .columns("StorageBin", "HandlingUnitExternalID")
        .where({
          Warehouse: warehouse,
          StorageBin: {
            in: storageBins,
          },
        }),
    );
    return hus.map((hu) => ({
      HandlingUnitNumber: hu.HandlingUnitExternalID!,
      EWMStorageBin: hu.StorageBin!,
    }));
  }

  public async readWarehouseOrders(
    ordersNo: string[],
  ): Promise<{ WarehouseOrder?: string; ExecutingResource?: string }[]> {
    const { warehouse } = this.params;
    return this.api_warehouse_order_task.run(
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

  public async readWarehouseStock(
    storageBin: string,
  ): Promise<WarehousePhysicalStockProduct[]> {
    const { warehouse } = this.params;
    return this.api_stock.run(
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
          EWMStorageBin: storageBin,
        }),
    );
  }

  public async readPiDocsByStorageBin(
    storageBin: string,
  ): Promise<WhsePhysicalInventoryItem[]> {
    const { warehouse } = this.params;
    return this.api_inventory.run(
      SELECT.from(WhsePhysicalInventoryItem).where({
        EWMWarehouse: warehouse,
        EWMStorageBin: storageBin,
      }),
    );
  }

  public async readPiDocsByKey(
    key: PiDocumentKey,
  ): Promise<WhsePhysicalInventoryItem[]> {
    const { warehouse } = this.params;
    if (key.itemNumber) {
      return this.api_inventory.run(
        SELECT.from(WhsePhysicalInventoryItem).where({
          EWMWarehouse: warehouse,
          PhysicalInventoryDocYear: key.year,
          PhysicalInventoryDocNumber: key.documentNumber,
          PhysicalInventoryItemNumber: key.itemNumber,
        }),
      );
    }
    return this.api_inventory.run(
      SELECT.from(WhsePhysicalInventoryItem).where({
        EWMWarehouse: warehouse,
        PhysicalInventoryDocYear: key.year,
        PhysicalInventoryDocNumber: key.documentNumber,
      }),
    );
  }

  public async readStorageBin(key: {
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
        this.LOG.info(`storage bin found`);
        return storage_bin;
      } else {
        this.LOG.info(`storage bin not found`);
        return undefined;
      }
    } catch (error) {
      this.LOG.info(`storage bin not found`);
      return undefined;
    }
  }

  public async readHandlingUnit(key: {
    warehouse: string;
    huident: string;
  }): Promise<HandlingUnit | undefined> {
    try {
      this.LOG.info(`Reading handling unit: ${key.huident}`);
      const handlingUnit = await this.api_handlingunit.run(
        SELECT.one(HandlingUnit)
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
      if (handlingUnit) {
        this.LOG.info(`Handling unit found at bin ${handlingUnit.StorageBin}`);
        return handlingUnit;
      } else {
        this.LOG.info(`Handling unit not found`);
        return undefined;
      }
    } catch (error) {
      this.LOG.info(`Handling unit not found`);
      return undefined;
    }
  }

  /**
   *
   * @param WarehouseOrder
   */
  public async assignOrderToResource(WarehouseOrder: string) {
    const { warehouse } = this.params;
    this.LOG.info(`assigning warehouse order: ${WarehouseOrder}`);
    const orderPath = `/WarehouseOrder(EWMWarehouse='${warehouse}',WarehouseOrder='${WarehouseOrder.padStart(10, "0")}')`;
    const order: unknown = await this.api_warehouse_order_task.get(
      orderPath,
      {},
    );
    if (
      !order ||
      typeof order !== "object" ||
      !("@odata.etag" in order) ||
      typeof order["@odata.etag"] !== "string"
    ) {
      throw new Error(`No ETag returned for warehouse order ${WarehouseOrder}`);
    }

    await this.api_warehouse_order_task.send({
      method: "POST",
      path: `${orderPath}/${ASSIGN_WAREHOUSE_ORDER}`,
      data: {},
      headers: { "if-match": order["@odata.etag"] },
    });
  }
}
