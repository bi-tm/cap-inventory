/* checksum : 77347f2d2ef4e8130e40b5672b69c3bc */
@cds.external : true
@CodeList.UnitsOfMeasure.Url : '../../../../default/iwbep/common/0001/$metadata'
@CodeList.UnitsOfMeasure.CollectionPath : 'UnitsOfMeasure'
@Common.ApplyMultiUnitBehaviorForSortingAndFiltering : true
@Capabilities.FilterFunctions : [
  'eq',
  'ne',
  'gt',
  'ge',
  'lt',
  'le',
  'and',
  'or',
  'contains',
  'startswith',
  'endswith',
  'any',
  'all'
]
@Capabilities.SupportedFormats : [ 'application/json', 'application/pdf' ]
@PDF.Features.DocumentDescriptionReference : '../../../../default/iwbep/common/0001/$metadata'
@PDF.Features.DocumentDescriptionCollection : 'MyDocumentDescriptions'
@PDF.Features.ArchiveFormat : true
@PDF.Features.Border : true
@PDF.Features.CoverPage : true
@PDF.Features.FitToPage : true
@PDF.Features.FontName : true
@PDF.Features.FontSize : true
@PDF.Features.HeaderFooter : true
@PDF.Features.IANATimezoneFormat : true
@PDF.Features.Margin : true
@PDF.Features.Padding : true
@PDF.Features.ResultSizeDefault : 20000
@PDF.Features.ResultSizeMaximum : 20000
@PDF.Features.Signature : true
@PDF.Features.TextDirectionLayout : true
@PDF.Features.Treeview : true
@PDF.Features.UploadToFileShare : true
@Capabilities.KeyAsSegmentSupported : true
@Capabilities.AsynchronousRequestsSupported : true
service api_whse_storage_bin_2 {
  @cds.external : true
  @cds.persistence.skip : true
  @Common.Label : 'Warehouse Storage Bin'
  @Capabilities.SearchRestrictions.Searchable : false
  @Capabilities.InsertRestrictions.Insertable : false
  @Capabilities.DeleteRestrictions.Deletable : false
  @Capabilities.UpdateRestrictions.Updatable : false
  @Capabilities.UpdateRestrictions.QueryOptions.SelectSupported : true
  @Capabilities.FilterRestrictions.FilterExpressionRestrictions : [
    {
      Property: EWMStorageBinMaximumWeight,
      AllowedExpressions: 'MultiValue'
    },
    { Property: EWMStorageBinUsedWeight, AllowedExpressions: 'MultiValue' },
    {
      Property: EWMStorageBinMaximumVolume,
      AllowedExpressions: 'MultiValue'
    },
    {
      Property: EWMStorageBinOccupiedVolume,
      AllowedExpressions: 'MultiValue'
    }
  ]
  entity WarehouseStorageBin {
    @Common.SAPObjectNodeTypeReference : 'Warehouse'
    @Core.Computed : true
    @Common.IsUpperCase : true
    @Common.Label : 'Warehouse Number'
    @Common.Heading : 'WhN'
    @Common.QuickInfo : 'Warehouse Number/Warehouse Complex'
    @Common.DocumentationRef : 'urn:sap-com:documentation:key?=type=DE&id=%2FSCWM%2FLGNUM'
    key EWMWarehouse : String(4) not null;
    @Core.Computed : true
    @Common.IsUpperCase : true
    @Common.Label : 'Storage Bin'
    @Common.Heading : 'Bin'
    @Common.DocumentationRef : 'urn:sap-com:documentation:key?=type=DE&id=%2FSCWM%2FLGPLA'
    key EWMStorageBin : String(18) not null;
    @Common.SAPObjectNodeTypeReference : 'WarehouseStorageType'
    @Common.IsUpperCase : true
    @Common.Label : 'Storage Type'
    @Common.Heading : 'Ty.'
    @Common.DocumentationRef : 'urn:sap-com:documentation:key?=type=DE&id=%2FSCWM%2FLGTYP'
    EWMStorageType : String(4) not null;
    @Common.Label : 'Empty Storage Bin'
    @Common.Heading : 'Empty'
    @Common.DocumentationRef : 'urn:sap-com:documentation:key?=type=DE&id=%2FSCWM%2FLAGP_KZLER'
    EWMStorageBinIsEmpty : Boolean not null;
    @Common.Label : 'Full Indicator'
    @Common.Heading : 'Full'
    @Common.QuickInfo : 'Indicator Whether Storage Bin is Full'
    @Common.DocumentationRef : 'urn:sap-com:documentation:key?=type=DE&id=%2FSCWM%2FLAGP_KZVOL'
    EWMStorageBinIsFull : Boolean not null;
    @Common.IsUpperCase : true
    @Common.Label : 'Verification'
    @Common.Heading : 'Verification Field for Mobile Data Entry'
    @Common.QuickInfo : 'Verification Field for Mobile Data Entry'
    EWMStorBinVerifiedByMobileID : String(18) not null;
    @Common.Label : 'Stock Removal Block'
    @Common.Heading : 'RB'
    @Common.QuickInfo : 'Block Indicator: For Stock Removals'
    @Common.DocumentationRef : 'urn:sap-com:documentation:key?=type=DE&id=%2FSCWM%2FLAGP_SKZUA'
    EWMStorBinIsBlockedForRemoval : Boolean not null;
    @Common.Label : 'Putaway Block'
    @Common.Heading : 'PB'
    @Common.QuickInfo : 'Block Indicator: For Putaways'
    @Common.DocumentationRef : 'urn:sap-com:documentation:key?=type=DE&id=%2FSCWM%2FLAGP_SKZUE'
    EWMStorBinIsBlockedForPutaway : Boolean not null;
    @Common.Label : 'Inventory Active'
    @Common.Heading : 'IA'
    @Common.QuickInfo : 'Storage Bin Blocked Because of Physical Inventory'
    @Common.DocumentationRef : 'urn:sap-com:documentation:key?=type=DE&id=%2FSCWM%2FLAGP_SKZSI'
    EWMStorBinIsBlockedDueToPInv : Boolean not null;
    @Common.IsUpperCase : true
    @Common.Label : 'Storage Bin Aisle'
    @Common.Heading : 'Bin Aisle'
    EWMStorBinFreeDefinedAisleText : String(18) not null;
    @Common.IsUpperCase : true
    @Common.Label : 'Storage Bin Stack'
    @Common.Heading : 'Stack'
    EWMStorBinFreeDefinedStackText : String(18) not null;
    @Common.IsUpperCase : true
    @Common.Label : 'Storage Bin Level'
    @Common.Heading : 'Bin Level'
    EWMStorBinFreeDefinedLevelText : String(18) not null;
    @Common.IsUnit : true
    @Common.Label : 'Weight Unit'
    @Common.Heading : 'Un'
    @Common.DocumentationRef : 'urn:sap-com:documentation:key?=type=DE&id=%2FSCWM%2FDE_WGT_UOM'
    WeightUnit : String(3) not null;
    @Measures.Unit : WeightUnit
    @Common.Label : 'Maximum Weight'
    @Common.Heading : 'Max. Wt'
    @Common.QuickInfo : 'Maximum Weight of Storage Bin'
    @Common.DocumentationRef : 'urn:sap-com:documentation:key?=type=DE&id=%2FSCWM%2FLAGP_LGEWI'
    EWMStorageBinMaximumWeight : Decimal(15, 3) not null;
    @Measures.Unit : WeightUnit
    @Common.Label : 'Weight Used'
    @Common.QuickInfo : 'Weight of Materials in Storage Bin'
    @Common.DocumentationRef : 'urn:sap-com:documentation:key?=type=DE&id=%2FSCWM%2FLAGP_MGEWI'
    EWMStorageBinUsedWeight : Decimal(15, 3) not null;
    @Common.IsUnit : true
    @Common.Label : 'Volume Unit'
    @Common.Heading : 'VUn'
    @Common.DocumentationRef : 'urn:sap-com:documentation:key?=type=DE&id=%2FSCWM%2FDE_VOL_UOM'
    VolumeUnit : String(3) not null;
    @Measures.Unit : VolumeUnit
    @Common.Label : 'Maximum Volume'
    @Common.DocumentationRef : 'urn:sap-com:documentation:key?=type=DE&id=%2FSCWM%2FDE_MAXV'
    EWMStorageBinMaximumVolume : Decimal(15, 3) not null;
    @Measures.Unit : VolumeUnit
    @Common.Label : 'Loading Volume'
    @Common.QuickInfo : 'Loading or Net Volume'
    EWMStorageBinOccupiedVolume : Decimal(15, 3) not null;
    @Common.Label : 'Total Capacity'
    @Common.QuickInfo : 'Total Capacity of Storage Bin'
    @Common.DocumentationRef : 'urn:sap-com:documentation:key?=type=DE&id=%2FSCWM%2FLAGP_LKAPV'
    EWMStorBinTotalCapacityValue : Decimal(15, 3) not null;
    @Common.Label : 'Remaining Capacity'
    @Common.Heading : 'Remain.Capacity'
    @Common.QuickInfo : 'Available Capacity in Storage Bin'
    @Common.DocumentationRef : 'urn:sap-com:documentation:key?=type=DE&id=%2FSCWM%2FLAGP_RKAPV'
    EWMStorBinAvailCapacityValue : Decimal(15, 3) not null;
    @Common.Label : 'X Coordinate'
    @Common.Heading : 'X Coord.'
    EWMStorBinWidthCoordinateValue : Decimal(10, 3) not null;
    @Common.Label : 'Y Coordinate'
    @Common.Heading : 'Y Coord.'
    EWMStorBinLengthCoordinateVal : Decimal(10, 3) not null;
    @Common.Label : 'Z Coordinate'
    @Common.Heading : 'Z Coord.'
    EWMStorBinHeightCoordinateVal : Decimal(10, 3) not null;
    @Common.IsUpperCase : true
    @Common.Label : 'PI Type'
    @Common.Heading : 'Ty.'
    @Common.QuickInfo : 'Physical Inventory Type'
    @Common.DocumentationRef : 'urn:sap-com:documentation:key?=type=DE&id=%2FSCWM%2FLVS_KZINV'
    EWMPhysicalInventoryType : String(2) not null;
    @Common.SAPObjectNodeTypeReference : 'WarehousePhysicalInventoryDoc'
    @Common.IsDigitSequence : true
    @Common.Label : 'PI Document Number'
    @Common.QuickInfo : 'Physical Inventory Document Number'
    PhysicalInventoryDocNumber : String(20) not null;
    @Common.SAPObjectNodeTypeReference : 'WarehousePhysicalInventoryDoc'
    @Common.IsDigitSequence : true
    @Common.Label : 'Item'
    PhysicalInventoryItemNumber : String(6) not null;
    @odata.Precision : 7
    @odata.Type : 'Edm.DateTimeOffset'
    @Common.Label : 'Count Date PhysInv'
    @Common.Heading : 'Date of Last Phys. Inv. Count'
    @Common.QuickInfo : 'Entered Date of Physical Inventory Count (Time Stamp)'
    PInvCountedUTCDateTime : Timestamp;
    @Common.IsUpperCase : true
    @Common.Label : 'Last Changed By'
    @Common.Heading : 'Last Changer'
    @Common.DocumentationRef : 'urn:sap-com:documentation:key?=type=DE&id=%2FSCWM%2FLAGP_UNAME'
    EWMStorageBinLastChangedByUser : String(12) not null;
    @odata.Precision : 0
    @odata.Type : 'Edm.DateTimeOffset'
    @Common.Label : 'Time Stamp'
    @Common.QuickInfo : 'UTC Time Stamp in Short Form (YYYYMMDDhhmmss)'
    @Common.DocumentationRef : 'urn:sap-com:documentation:key?=type=DE&id=TIMESTAMP'
    EWMStorageBinLastChgDateTime : DateTime;
    @Common.IsDigitSequence : true
    @Common.Label : 'Warehouse Task'
    @Common.Heading : 'Whse Task'
    @Common.DocumentationRef : 'urn:sap-com:documentation:key?=type=DE&id=%2FSCWM%2FTANUM_NOCONV'
    EWMStorageBinLastWarehouseTask : String(12) not null;
    @Common.Label : 'First Putaway'
    @Common.Heading : 'First Ptwy'
    @Common.QuickInfo : 'Date of First Putaway'
    EWMStorageBinFirstPutawayDate : Date;
    @odata.Precision : 0
    @odata.Type : 'Edm.DateTimeOffset'
    @Common.Label : 'Last Movement'
    @Common.QuickInfo : 'Last Movement to Bin'
    EWMStorageBinLastMvtDateTime : DateTime;
    @odata.Precision : 0
    @odata.Type : 'Edm.DateTimeOffset'
    @Common.Label : 'Last Clearing'
    @Common.Heading : 'Last Clrg'
    @Common.QuickInfo : 'Last Bin Clearing'
    EWMStorageBinLastClrgDateTime : DateTime;
    @Common.IsUpperCase : true
    @Common.Label : 'Fixed Stor. Bin Type'
    @Common.Heading : 'FBinTp'
    @Common.QuickInfo : 'Fixed Storage Bin Type'
    EWMStorageBinFixedBinType : String(1) not null;
    @Common.Label : 'Bin Angle for Align.'
    @Common.Heading : 'Angle'
    @Common.QuickInfo : 'Angle for Alignment of a Storage Bin (Degrees)'
    EWMStorageBinAngleValue : Decimal(4, 1) not null;
    @Common.Label : 'No. of HUs'
    @Common.QuickInfo : 'Number of Handling Units in Storage Bin'
    @Common.DocumentationRef : 'urn:sap-com:documentation:key?=type=DE&id=%2FSCWM%2FLAGP_ANZLE'
    EWMStorBinNumberOfHndlgUnits : Decimal(precision: 6) not null;
    @Common.IsDigitSequence : true
    @Common.Label : 'Maximum No. of HUs'
    @Common.Heading : 'Max HUs'
    @Common.QuickInfo : 'Maximum Number of Handling Units in Storage Bin'
    @Common.DocumentationRef : 'urn:sap-com:documentation:key?=type=DE&id=%2FSCWM%2FLAGP_MAXLE'
    EWMStorBinMaxNmbrOfHndlgUnits : String(6) not null;
    @Common.IsUpperCase : true
    @Common.Label : 'Storage Section'
    @Common.Heading : 'Sec.'
    @Common.DocumentationRef : 'urn:sap-com:documentation:key?=type=DE&id=%2FSCWM%2FLGBER'
    EWMStorageSection : String(4) not null;
    @Common.IsUpperCase : true
    @Common.Label : 'Storage Bin Type'
    @Common.Heading : 'BT'
    @Common.DocumentationRef : 'urn:sap-com:documentation:key?=type=DE&id=%2FSCWM%2FLVS_LPTYP'
    EWMStorageBinType : String(4) not null;
    @Common.IsUpperCase : true
    @Common.Label : 'Bin Access Type'
    EWMStorageBinAccessType : String(4) not null;
    @Common.IsUpperCase : true
    @Common.Label : 'Storage Bin Section'
    @Common.Heading : 'S'
    @Common.DocumentationRef : 'urn:sap-com:documentation:key?=type=DE&id=%2FSCWM%2FLVS_PLAUF'
    EWMStorageBinSection : String(1) not null;
    @Common.IsUpperCase : true
    @Common.Label : 'Bin position'
    @Common.Heading : 'Pos'
    @Common.QuickInfo : 'Position in Storage Bin'
    @Common.DocumentationRef : 'urn:sap-com:documentation:key?=type=DE&id=%2FSCWM%2FLVS_PLPOS'
    EWMStorageBinPosition : String(2) not null;
    @Common.IsUpperCase : true
    @Common.Label : 'Bin Section'
    @Common.QuickInfo : 'Bin Section of a Storage Bin'
    @Common.DocumentationRef : 'urn:sap-com:documentation:key?=type=DE&id=%2FSCWM%2FDE_BINSC'
    EWMStorBinFreeDfndSectionText : String(18) not null;
    @Common.IsUpperCase : true
    @Common.Label : 'Division'
    @Common.Heading : 'A'
    @Common.QuickInfo : 'Storage Bin is Subdivided'
    EWMStorageBinSubdivision : String(1) not null;
    @Common.IsUpperCase : true
    @Common.Label : 'Storage Group'
    @Common.Heading : 'StGrp'
    @Common.QuickInfo : 'Storage Group for Layout-Oriented Storage Control'
    @Common.DocumentationRef : 'urn:sap-com:documentation:key?=type=DE&id=%2FSCWM%2FDE_LGBER_LGST'
    EWMStorageGroup : String(4) not null;
  };
};

