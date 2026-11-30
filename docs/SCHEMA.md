# Schema data

Dibuat otomatis (F0.2, `app/tools/schema-dump.js`) pada 2026-12-01. Jangan diedit manual — buat ulang (lihat README / DATA.md).

## Ringkasan record

| Sumber | ID | Layer / tabel | Geometri | Record |
| --- | --- | --- | --- | --- |
| Utility Network | 0 | Water Device | Point | 360 |
| Utility Network | 1 | Water Assembly | Point | 0 |
| Utility Network | 2 | Water Junction | Point | 169 |
| Utility Network | 3 | Water Line | Polyline | 394 |
| Utility Network | 4 | Water Network | Polyline | 11 |
| Utility Network | 5 | Structure Junction | Point | 0 |
| Utility Network | 6 | Structure Line | Polyline | 0 |
| Utility Network | 7 | Structure Boundary | Polygon | 10 |
| Utility Network | 8 | Network Utility Network | Utility Network Layer | – |
| Utility Network | 9 | Dirty Areas | Polygon | 0 |
| Utility Network | 12 | Structure Junction Object | tabel | 0 |
| Utility Network | 13 | Structure Edge Object | tabel | 0 |
| Utility Network | 14 | Water Junction Object | tabel | 0 |
| Utility Network | 15 | Water Edge Object | tabel | 0 |
| tiger | 1 | LeakEvent | Point | 26 |
| tiger | 3 | PipeConditionSnapshot | tabel | 92 |
| tiger | 4 | PipeConditionSnapshot_EstimateTimeToEvent | tabel | 92 |
| tiger | 5 | PipeFailurePrediction | Polyline | 69 |
| tiger | 0 | ConsumptionProfileAverage_2026_Annual_ClustersOutliers | Point | 144 |
| tiger | 3 | ConsumptionProfilePoint_2026 | Point | 1728 |

## Utility Network — ArcGIS Enterprise (gis.esriindonesia.co.id)

Service: https://gis.esriindonesia.co.id/server/rest/services/UN_GeoInnovation2026_WaterNetwork/FeatureServer

### 0 · Water Device

Geometri: Point · Record: 360 · Subtype field: `ASSETGROUP` · Display field: `ASSETGROUP`

| Field | Alias | Tipe | Domain |
| --- | --- | --- | --- |
| `objectid` | Object ID | OID |  |
| `assetgroup` | Asset group | Integer |  |
| `assettype` | Asset type | SmallInteger |  |
| `associationstatus` | Association status | SmallInteger | `Network_146_AssociationStatus` |
| `issubnetworkcontroller` | Is subnetwork controller | SmallInteger | `Network_146_IsSubnetworkController` |
| `isconnected` | Is connected | SmallInteger | `Network_146_IsConnected` |
| `subnetworkcontrollername` | Subnetwork controller name | String(2000) |  |
| `tiername` | Tier name | SmallInteger | `Network_146_TierName` |
| `tierrank` | Tier rank | Integer |  |
| `terminalconfiguration` | Terminal path | String(128) |  |
| `globalid` | Global ID | GlobalID |  |
| `cpsubnetworkname` | CP Subnetwork Name | String(2000) |  |
| `supportedsubnetworkname` | Supported subnetwork name | String(2000) |  |
| `supportingsubnetworkname` | Supporting subnetwork name | String(2000) |  |
| `systemsubnetworkname` | System Subnetwork Name | String(2000) |  |
| `pressuresubnetworkname` | Pressure Subnetwork Name | String(2000) |  |
| `isolationsubnetworkname` | Isolation Subnetwork Name | String(2000) |  |
| `dmasubnetworkname` | DMA Subnetwork Name | String(2000) |  |
| `creationdate` | Creation date | Date |  |
| `creator` | Creator | String(255) |  |
| `lastupdate` | Last update | Date |  |
| `updatedby` | Updated by | String(255) |  |
| `diameter` | diameter: Diameter, Diameter 1, Height, Inlet Diameter, Pipe Diameter, Weight | Double |  |
| `secondarydiameter` | secondarydiameter: Diameter 2, Nozzle Diameter, Outlet Diameter, Width | Double |  |
| `pressure` | pressure: Amperage, Pressure, Rated Pressure, Volume | Double |  |
| `designtype` | designtype: Anode Count, Design Type, Manufacturer, Pump Type, Test Wire Count, Valve Type, Wire Count | SmallInteger |  |
| `normalstatus` | Normal Status | SmallInteger | `Pipeline_Valve_Status` |
| `presentstatus` | Present Status | SmallInteger | `Pipeline_Valve_Status` |
| `additionaldetails` | additionaldetails: Clockwise to Close, Cooling Method, Critical, Material | SmallInteger |  |
| `designinfo` | designinfo: Anode Depth, Rated Flow, Turns to Close, Voltage | Double |  |
| `operable` | Operable | SmallInteger | `Boolean` |
| `name` | Name | String(64) |  |
| `installdate` | Install Date | Date |  |
| `assetid` | Asset ID | String(64) |  |
| `accountid` | Account ID | String(50) |  |
| `ownedby` | Owned By | SmallInteger | `Asset_Owner` |
| `maintby` | Maintained By | SmallInteger | `Asset_Manager` |
| `additionaldevice` | additionaldevice: Additional Device, Has Bypass, Internal Meter, Metered | SmallInteger |  |
| `notes` | Notes | String(2000) |  |
| `symbolrotation` | Symbol Rotation | SmallInteger | `Symbol_Rotation` |
| `lastmaint` | Last Maintenance | Date |  |
| `lifecyclestatus` | Lifecycle Status | SmallInteger | `Lifecycle_Combined` |
| `bondedinsulated` | Bonded/Insulated | SmallInteger | `Bonded_Insulated` |
| `cptraceability` | Cathodic Protection Traceability | SmallInteger | `Yes_No` |
| `inservicedate` | In-Service Date | Date |  |
| `retireddate` | Retired Date | Date |  |
| `spatialsource` | Spatial Source | SmallInteger | `Spatial_Source` |
| `spatialconfidence` | Spatial Confidence | SmallInteger | `Spatial_Confidence` |
| `cpoverride` | Cathodic Protection Override | SmallInteger | `CP_Traceability` |
| `manufacturer` | Manufacturer | SmallInteger |  |
| `operator` | Postindicator Valve | SmallInteger |  |

Subtype `ASSETGROUP` — domain per subtype:

| Kode | Subtype | Domain per field |
| --- | --- | --- |
| 0 | Unknown | assettype: `Network_146_UnknownAssetType` |
| 1 | Flow Valve | lifecyclestatus: `Lifecycle_Status`<br>diameter: `Water_Diameter`<br>assettype: `Asset_Type_Water_Device_Flow_Valve` |
| 2 | System Valve | additionaldetails: `Pipeline_Valve_Close_Direction`<br>lifecyclestatus: `Lifecycle_Status`<br>diameter: `Water_Diameter`<br>designtype: `Water_Valve_Type`<br>additionaldevice: `Yes_No`<br>assettype: `Asset_Type_Water_Device_System_Valve` |
| 3 | Pressure Valve | lifecyclestatus: `Lifecycle_Status`<br>diameter: `Water_Diameter`<br>assettype: `Asset_Type_Water_Device_Pressure_Valve` |
| 4 | Station | lifecyclestatus: `Lifecycle_Status`<br>assettype: `Asset_Type_Water_Device_Station` |
| 5 | Pump | lifecyclestatus: `Lifecycle_Status`<br>diameter: `Water_Pump_Diameter`<br>designtype: `Water_Pump_Type`<br>additionaldevice: `Yes_No`<br>assettype: `Asset_Type_Water_Device_Pump`<br>secondarydiameter: `Water_Pump_Diameter` |
| 6 | Service Valve | additionaldetails: `Pipeline_Valve_Close_Direction`<br>operator: `Yes_No`<br>lifecyclestatus: `Lifecycle_Status`<br>diameter: `Water_Diameter`<br>designtype: `Water_Valve_Type`<br>assettype: `Asset_Type_Water_Device_Service_Valve` |
| 7 | Fire Hydrant | lifecyclestatus: `Lifecycle_Status`<br>manufacturer: `Water_Fire_Hydrant_Manufacturer`<br>diameter: `Water_Hydrant_Service_Diameter`<br>additionaldevice: `Yes_No`<br>assettype: `Asset_Type_Water_Device_Fire_Hydrant`<br>secondarydiameter: `Water_Hydrant_Nozzle_Diameter` |
| 8 | Outlet | lifecyclestatus: `Lifecycle_Status`<br>assettype: `Asset_Type_Water_Device_Outlet` |
| 9 | Flushing and Blow Off | lifecyclestatus: `Lifecycle_Status`<br>assettype: `Asset_Type_Water_Device_Flushing_and_Blow_Off` |
| 10 | Service Meter | lifecyclestatus: `Lifecycle_Status`<br>diameter: `Water_Meter_Diameter`<br>assettype: `Asset_Type_Water_Device_Service_Meter` |
| 11 | Monitoring | lifecyclestatus: `Lifecycle_Status`<br>assettype: `Asset_Type_Water_Device_Monitoring` |
| 12 | Service Connection | additionaldetails: `Yes_No`<br>lifecyclestatus: `Lifecycle_Status`<br>additionaldevice: `Yes_No`<br>assettype: `Asset_Type_Water_Device_Service_Connection` |
| 13 | System Meter | lifecyclestatus: `Lifecycle_Status`<br>diameter: `Water_Meter_Diameter`<br>assettype: `Asset_Type_Water_Device_System_Meter` |
| 15 | Supply | lifecyclestatus: `Lifecycle_Status`<br>diameter: `Water_Well_Diameter`<br>assettype: `Asset_Type_Water_Device_Supply` |
| 17 | Filter | lifecyclestatus: `Lifecycle_Status`<br>assettype: `Asset_Type_Water_Device_Filter` |
| 18 | Controller | lifecyclestatus: `Lifecycle_Status`<br>assettype: `Asset_Type_Water_Device_Controller` |
| 19 | Injection Facility | lifecyclestatus: `Lifecycle_Status`<br>assettype: `Asset_Type_Water_Device_Injection_Facility` |
| 20 | Storage | lifecyclestatus: `Lifecycle_Status`<br>assettype: `Asset_Type_Water_Device_Storage` |
| 50 | Anode | additionaldetails: `CP_Anode_Material_short`<br>lifecyclestatus: `Lifecycle_Status`<br>diameter: `CP_Anode_Weight`<br>assettype: `Asset_Type_Water_Device_Anode` |
| 51 | Rectifier | additionaldetails: `CP_Rectifier_Cooling_Method`<br>lifecyclestatus: `Lifecycle_Status`<br>manufacturer: `CP_Rectifier_Manufacturer_int`<br>additionaldevice: `Yes_No`<br>assettype: `Asset_Type_Water_Device_Rectifier` |
| 52 | Test Point | lifecyclestatus: `Lifecycle_Status`<br>designtype: `CP_Test_Point_Wire_Count`<br>assettype: `Asset_Type_Water_Device_Test_Point` |
| 53 | Groundbed | additionaldetails: `Groundbed_Depth`<br>lifecyclestatus: `Lifecycle_Status`<br>assettype: `Asset_Type_Water_Device_Groundbed` |

### 1 · Water Assembly

Geometri: Point · Record: 0 · Subtype field: `ASSETGROUP` · Display field: `ASSETGROUP`

| Field | Alias | Tipe | Domain |
| --- | --- | --- | --- |
| `objectid` | Object ID | OID |  |
| `assetgroup` | Asset group | Integer |  |
| `assettype` | Asset type | SmallInteger |  |
| `associationstatus` | Association status | SmallInteger | `Network_146_AssociationStatus` |
| `globalid` | Global ID | GlobalID |  |
| `supportedsubnetworkname` | Supported subnetwork name | String(2000) |  |
| `creationdate` | Creation date | Date |  |
| `creator` | Creator | String(255) |  |
| `lastupdate` | Last update | Date |  |
| `updatedby` | Updated by | String(255) |  |
| `installdate` | Install Date | Date |  |
| `assetid` | Asset ID | String(64) |  |
| `notes` | Notes | String(2000) |  |
| `locked` | Locked | SmallInteger |  |
| `symbolrotation` | Symbol Rotation | SmallInteger | `Symbol_Rotation` |
| `lifecyclestatus` | Lifecycle Status | SmallInteger | `Lifecycle_Combined` |
| `inservicedate` | In-Service Date | Date |  |
| `retireddate` | Retired Date | Date |  |
| `spatialsource` | Spatial Source | SmallInteger | `Spatial_Source` |
| `spatialconfidence` | Spatial Confidence | SmallInteger | `Spatial_Confidence` |

Subtype `ASSETGROUP` — domain per subtype:

| Kode | Subtype | Domain per field |
| --- | --- | --- |
| 0 | Unknown | assettype: `Network_146_UnknownAssetType` |
| 3 | Backflow | locked: `Yes_No`<br>assettype: `Asset_Type_Water_Assembly_Backflow`<br>lifecyclestatus: `Lifecycle_Status` |
| 5 | Blow Off | assettype: `Asset_Type_Water_Assembly_Blow_Off`<br>lifecyclestatus: `Lifecycle_Status` |
| 6 | Meter Station | assettype: `Asset_Type_Water_Assembly_Meter_Station`<br>lifecyclestatus: `Lifecycle_Status` |
| 7 | Horizontal Valve | assettype: `Asset_Type_Water_Assembly_Horizontal_Valve`<br>lifecyclestatus: `Lifecycle_Status` |
| 8 | Pressure Reducing Station | assettype: `Asset_Type_Water_Assembly_Pressure_Reducing_Station`<br>lifecyclestatus: `Lifecycle_Status` |
| 10 | Hydrant | assettype: `Asset_Type_Water_Assembly_Hydrant`<br>lifecyclestatus: `Lifecycle_Status` |
| 9 | Air Vacuum and Air Release | assettype: `Asset_Type_Water_Assembly_Air_Vacuum_and_Air_Release`<br>lifecyclestatus: `Lifecycle_Status` |

### 2 · Water Junction

Geometri: Point · Record: 169 · Subtype field: `ASSETGROUP` · Display field: `ASSETGROUP`

| Field | Alias | Tipe | Domain |
| --- | --- | --- | --- |
| `objectid` | Object ID | OID |  |
| `assetgroup` | Asset group | Integer |  |
| `assettype` | Asset type | SmallInteger |  |
| `associationstatus` | Association status | SmallInteger | `Network_146_AssociationStatus` |
| `isconnected` | Is connected | SmallInteger | `Network_146_IsConnected` |
| `globalid` | Global ID | GlobalID |  |
| `cpsubnetworkname` | CP Subnetwork Name | String(2000) |  |
| `supportedsubnetworkname` | Supported subnetwork name | String(2000) |  |
| `supportingsubnetworkname` | Supporting subnetwork name | String(2000) |  |
| `systemsubnetworkname` | System Subnetwork Name | String(2000) |  |
| `pressuresubnetworkname` | Pressure Subnetwork Name | String(2000) |  |
| `isolationsubnetworkname` | Isolation Subnetwork Name | String(2000) |  |
| `dmasubnetworkname` | DMA Subnetwork Name | String(2000) |  |
| `creationdate` | Creation date | Date |  |
| `creator` | Creator | String(255) |  |
| `lastupdate` | Last update | Date |  |
| `updatedby` | Updated by | String(255) |  |
| `installdate` | Install Date | Date |  |
| `assetid` | Asset ID | String(64) |  |
| `notes` | Notes | String(2000) |  |
| `symbolrotation` | Symbol Rotation | SmallInteger | `Symbol_Rotation` |
| `diameter` | Diameter | Double |  |
| `lifecyclestatus` | Lifecycle Status | SmallInteger | `Lifecycle_Combined` |
| `bondedinsulated` | Bonded/Insulated | SmallInteger | `Bonded_Insulated` |
| `cptraceability` | Cathodic Protection Traceability | SmallInteger | `Yes_No` |
| `inservicedate` | In-Service Date | Date |  |
| `retireddate` | Retired Date | Date |  |
| `spatialsource` | Spatial Source | SmallInteger | `Spatial_Source` |
| `spatialconfidence` | Spatial Confidence | SmallInteger | `Spatial_Confidence` |
| `ownedby` | Owned By | SmallInteger | `Asset_Owner` |
| `maintby` | Maintained By | SmallInteger | `Asset_Manager` |
| `cpoverride` | Cathodic Protection Override | SmallInteger | `CP_Traceability` |

Subtype `ASSETGROUP` — domain per subtype:

| Kode | Subtype | Domain per field |
| --- | --- | --- |
| 0 | Unknown | assettype: `Network_146_UnknownAssetType` |
| 20 | Fitting | lifecyclestatus: `Lifecycle_Status`<br>diameter: `Water_Fitting_Diameter`<br>assettype: `Asset_Type_Water_Junction_Fitting` |
| 50 | Wire Junction | assettype: `Asset_Type_Water_Junction_Wire_Junction`<br>lifecyclestatus: `Lifecycle_Status` |
| 51 | Insulation Junction | assettype: `Asset_Type_Water_Junction_Insulation_Junction`<br>lifecyclestatus: `Lifecycle_Status` |

### 3 · Water Line

Geometri: Polyline · Record: 394 · Subtype field: `ASSETGROUP` · Display field: `ASSETGROUP`

| Field | Alias | Tipe | Domain |
| --- | --- | --- | --- |
| `objectid` | Object ID | OID |  |
| `assetgroup` | Asset group | Integer |  |
| `assettype` | Asset type | SmallInteger |  |
| `associationstatus` | Association status | SmallInteger | `Network_146_AssociationStatus` |
| `isconnected` | Is connected | SmallInteger | `Network_146_IsConnected` |
| `fromdeviceterminal` | From device terminal | SmallInteger | `Network_146_TerminalNames` |
| `todeviceterminal` | To device terminal | SmallInteger | `Network_146_TerminalNames` |
| `flowdirection` | Flow direction | SmallInteger | `Network_146_FlowDirection` |
| `globalid` | Global ID | GlobalID |  |
| `cpsubnetworkname` | CP Subnetwork Name | String(2000) |  |
| `supportedsubnetworkname` | Supported subnetwork name | String(2000) |  |
| `supportingsubnetworkname` | Supporting subnetwork name | String(2000) |  |
| `systemsubnetworkname` | System Subnetwork Name | String(2000) |  |
| `pressuresubnetworkname` | Pressure Subnetwork Name | String(2000) |  |
| `isolationsubnetworkname` | Isolation Subnetwork Name | String(2000) |  |
| `dmasubnetworkname` | DMA Subnetwork Name | String(2000) |  |
| `creationdate` | Creation date | Date |  |
| `creator` | Creator | String(255) |  |
| `lastupdate` | Last update | Date |  |
| `updatedby` | Updated by | String(255) |  |
| `installdate` | Install Date | Date |  |
| `assetid` | Asset ID | String(64) |  |
| `ownedby` | Owned By | SmallInteger | `Asset_Owner` |
| `maintby` | Maintained By | SmallInteger | `Asset_Manager` |
| `notes` | Notes | String(2000) |  |
| `diameter` | diameter: Cable Gauge, Diameter, Wire Size | Double |  |
| `measuredlength` | Measured Length | Double |  |
| `adddetails` | adddetails: Color Code, Tracer Wire | SmallInteger |  |
| `lifecyclestatus` | Lifecycle Status | SmallInteger | `Lifecycle_Combined` |
| `bondedinsulated` | Bonded/Insulated | SmallInteger | `Bonded_Insulated` |
| `cptraceability` | Cathodic Protection Traceability | SmallInteger | `Yes_No` |
| `inservicedate` | In-Service Date | Date |  |
| `retireddate` | Retired Date | Date |  |
| `material` | Material | SmallInteger |  |
| `cpoverride` | Cathodic Protection Override | SmallInteger | `CP_Traceability` |
| `designtype` | Water Type | SmallInteger |  |
| `spatialsource` | Spatial Source | SmallInteger | `Spatial_Source` |
| `spatialconfidence` | Spatial Confidence | SmallInteger | `Spatial_Confidence` |
| `Shape__Length` | st_length(shape) | Double |  |

Subtype `ASSETGROUP` — domain per subtype:

| Kode | Subtype | Domain per field |
| --- | --- | --- |
| 0 | Unknown | assettype: `Network_146_UnknownAssetType` |
| 1 | Water Main | lifecyclestatus: `Lifecycle_Status`<br>diameter: `Water_Main_Diameter`<br>material: `Water_Main_Material`<br>designtype: `Water_Type`<br>adddetails: `Yes_No`<br>assettype: `Asset_Type_Water_Line_Water_Main` |
| 2 | Service | lifecyclestatus: `Lifecycle_Status`<br>diameter: `Water_Service_Diameter`<br>material: `Water_Service_Material`<br>designtype: `Water_Type`<br>adddetails: `Yes_No`<br>assettype: `Asset_Type_Water_Line_Service` |
| 50 | Bonding Line | diameter: `CP_Wire_Gauge`<br>assettype: `Asset_Type_Water_Line_Bonding_Line` |
| 51 | Test Lead Wire | diameter: `CP_Wire_Gauge`<br>assettype: `Asset_Type_Water_Line_Test_Lead_Wire` |
| 52 | Rectifier Cable | diameter: `CP_Wire_Gauge`<br>assettype: `Asset_Type_Water_Line_Rectifier_Cable` |

### 4 · Water Network

Geometri: Polyline · Record: 11 · Subtype field: `TIERNAME` · Display field: `SUBNETWORKNAME`

| Field | Alias | Tipe | Domain |
| --- | --- | --- | --- |
| `objectid` | Object ID | OID |  |
| `subnetworkname` | Subnetwork name | String(64) |  |
| `isdirty` | Is dirty | SmallInteger | `Network_146_IsDirty` |
| `tiername` | Tier name | SmallInteger |  |
| `subnetworkcontrollernames` | Subnetwork controller names | String(1073741822) |  |
| `lastupdatesubnetwork` | Last update subnetwork | Date |  |
| `lastackexportsubnetwork` | Last ack export subnetwork | Date |  |
| `globalid` | Global ID | GlobalID |  |
| `creationdate` | Creation date | Date |  |
| `creator` | Creator | String(255) |  |
| `lastupdate` | Last update | Date |  |
| `updatedby` | Updated by | String(255) |  |
| `serviceconcnt` | Service Connection Count | Integer |  |
| `subnetworklength` | Subnetwork Length | Double |  |
| `hydrantcnt` | Hydrant Count | Integer |  |
| `servlvcnt` | Service Valve Count | Integer |  |
| `protcnt` | Protective Device Count | Integer |  |
| `distsubnetworklength` | Distribution Subnetwork Length | Double |  |
| `transsubnetworklength` | Transmission Subnetwork Length | Double |  |
| `Shape__Length` | st_length(shape) | Double |  |

Subtype `TIERNAME` — domain per subtype:

| Kode | Subtype | Domain per field |
| --- | --- | --- |
| 0 | Unknown |  |
| 1 | Water Cathodic Protection |  |
| 2 | Water System |  |
| 3 | Water Pressure |  |
| 4 | Water Isolation |  |
| 5 | Water District Metered Areas (DMAs) |  |

### 5 · Structure Junction

Geometri: Point · Record: 0 · Subtype field: `ASSETGROUP` · Display field: `ASSETGROUP`

| Field | Alias | Tipe | Domain |
| --- | --- | --- | --- |
| `objectid` | Object ID | OID |  |
| `assetgroup` | Asset group | Integer |  |
| `assettype` | Asset type | SmallInteger |  |
| `associationstatus` | Association status | SmallInteger | `Network_146_AssociationStatus` |
| `subnetworkname` | Subnetwork name | String(2000) |  |
| `globalid` | Global ID | GlobalID |  |
| `creationdate` | Creation date | Date |  |
| `creator` | Creator | String(255) |  |
| `lastupdate` | Last update | Date |  |
| `updatedby` | Updated by | String(255) |  |
| `name` | Name | String(64) |  |
| `assetid` | Asset ID | String(64) |  |
| `dimension` | Dimension | SmallInteger |  |
| `depth` | Depth | Double |  |
| `notes` | Notes | String(2000) |  |
| `symbolrotation` | Symbol Rotation | SmallInteger | `Symbol_Rotation` |
| `installdate` | Install Date | Date |  |
| `lifecyclestatus` | Lifecycle Status | SmallInteger | `Lifecycle_Combined` |
| `inservicedate` | In-Service Date | Date |  |
| `retireddate` | Retired Date | Date |  |
| `spatialsource` | Spatial Source | SmallInteger | `Spatial_Source` |
| `spatialconfidence` | Spatial Confidence | SmallInteger | `Spatial_Confidence` |
| `ownedby` | Owned By | SmallInteger | `Asset_Owner` |
| `maintby` | Maintained By | SmallInteger | `Asset_Manager` |

Subtype `ASSETGROUP` — domain per subtype:

| Kode | Subtype | Domain per field |
| --- | --- | --- |
| 0 | Unknown | assettype: `Network_146_UnknownAssetType` |
| 2 | Pipe Anchor | assettype: `Asset_Type_Structure_Junction_Pipeline_Anchor`<br>lifecyclestatus: `Lifecycle_Status` |
| 3 | Pipe Support | assettype: `Asset_Type_Structure_Junction_Pipeline_Pipe_Support`<br>lifecyclestatus: `Lifecycle_Status` |
| 4 | Pipe Hanger | assettype: `Asset_Type_Structure_Junction_Pipeline_Pipe_Hanger`<br>lifecyclestatus: `Lifecycle_Status` |
| 6 | Pipe Vault | assettype: `Asset_Type_Structure_Junction_Pipeline_Vault`<br>lifecyclestatus: `Lifecycle_Status` |
| 7 | Pipe Box | assettype: `Asset_Type_Structure_Junction_Pipeline_Valve_Box`<br>lifecyclestatus: `Lifecycle_Status` |
| 10 | Pipe Access Point | depth: `Pipe_Access_Point_Depth`<br>dimension: `Pipe_Access_Point_Size`<br>assettype: `Asset_Type_Structure_Junction_Pipe_Access_Point`<br>lifecyclestatus: `Lifecycle_Status` |

### 6 · Structure Line

Geometri: Polyline · Record: 0 · Subtype field: `ASSETGROUP` · Display field: `ASSETGROUP`

| Field | Alias | Tipe | Domain |
| --- | --- | --- | --- |
| `objectid` | Object ID | OID |  |
| `assetgroup` | Asset group | Integer |  |
| `assettype` | Asset type | SmallInteger |  |
| `associationstatus` | Association status | SmallInteger | `Network_146_AssociationStatus` |
| `subnetworkname` | Subnetwork name | String(2000) |  |
| `flowdirection` | Flow direction | SmallInteger | `Network_146_FlowDirection` |
| `globalid` | Global ID | GlobalID |  |
| `creationdate` | Creation date | Date |  |
| `creator` | Creator | String(255) |  |
| `lastupdate` | Last update | Date |  |
| `updatedby` | Updated by | String(255) |  |
| `measuredlength` | Measured Length | Double |  |
| `assetid` | Asset ID | String(64) |  |
| `diameter` | Diameter | Double |  |
| `lifecyclestatus` | Lifecycle Status | SmallInteger | `Lifecycle_Combined` |
| `installdate` | Install Date | Date |  |
| `inservicedate` | In-Service Date | Date |  |
| `retireddate` | Retired Date | Date |  |
| `spatialsource` | Spatial Source | SmallInteger | `Spatial_Source` |
| `spatialconfidence` | Spatial Confidence | SmallInteger | `Spatial_Confidence` |
| `filltype` | Fill Type | SmallInteger |  |
| `Shape__Length` | st_length(shape) | Double |  |

Subtype `ASSETGROUP` — domain per subtype:

| Kode | Subtype | Domain per field |
| --- | --- | --- |
| 0 | Unknown | assettype: `Network_146_UnknownAssetType` |
| 1 | Pipe Casing | diameter: `Pipeline_Casing_Diameter`<br>filltype: `Pipeline_Casing_Fill_Type`<br>assettype: `Asset_Type_Structure_Line_Pipeline_Casing`<br>lifecyclestatus: `Lifecycle_Status` |

### 7 · Structure Boundary

Geometri: Polygon · Record: 10 · Subtype field: `ASSETGROUP` · Display field: `ASSETGROUP`

| Field | Alias | Tipe | Domain |
| --- | --- | --- | --- |
| `objectid` | Object ID | OID |  |
| `assetgroup` | Asset group | Integer |  |
| `assettype` | Asset type | SmallInteger |  |
| `associationstatus` | Association status | SmallInteger | `Network_146_AssociationStatus` |
| `subnetworkname` | Subnetwork name | String(2000) |  |
| `globalid` | Global ID | GlobalID |  |
| `creationdate` | Creation date | Date |  |
| `creator` | Creator | String(255) |  |
| `lastupdate` | Last update | Date |  |
| `updatedby` | Updated by | String(255) |  |
| `name` | Name | String(64) |  |
| `assetid` | Asset ID | String(64) |  |
| `lifecyclestatus` | Lifecycle Status | SmallInteger | `Lifecycle_Combined` |
| `installdate` | Install Date | Date |  |
| `inservicedate` | In-Service Date | Date |  |
| `retireddate` | Retired Date | Date |  |
| `spatialsource` | Spatial Source | SmallInteger | `Spatial_Source` |
| `spatialconfidence` | Spatial Confidence | SmallInteger | `Spatial_Confidence` |
| `notes` | Notes | String(2000) |  |
| `Shape__Area` | st_area(shape) | Double |  |
| `Shape__Length` | st_length(shape) | Double |  |

Subtype `ASSETGROUP` — domain per subtype:

| Kode | Subtype | Domain per field |
| --- | --- | --- |
| 0 | Unknown | assettype: `Network_146_UnknownAssetType` |
| 503 | Water Storage Boundary | assettype: `Asset_Type_Structure_Boundary_Water_Storage_Boundary`<br>lifecyclestatus: `Lifecycle_Status` |
| 505 | Water Pump Station Boundary | assettype: `Asset_Type_Structure_Boundary_Water_Pump_Station_Boundary`<br>lifecyclestatus: `Lifecycle_Status` |
| 507 | Water Supply Boundary | assettype: `Asset_Type_Structure_Boundary_Water_Supply_Boundary`<br>lifecyclestatus: `Lifecycle_Status` |
| 2 | Pipe Vault | assettype: `Asset_Type_Structure_Boundary_Pipeline_Pipe_Vault`<br>lifecyclestatus: `Lifecycle_Status` |

### 8 · Network Utility Network

Geometri: Utility Network Layer · Record: –

| Field | Alias | Tipe | Domain |
| --- | --- | --- | --- |

### 9 · Dirty Areas

Geometri: Polygon · Record: 0 · Display field: `errormessage`

| Field | Alias | Tipe | Domain |
| --- | --- | --- | --- |
| `objectid` | Object ID | OID |  |
| `isretired` | Is retired | Integer |  |
| `status` | Status | Integer |  |
| `sourceid` | Network Source ID | Integer | `Network_146_FeatureSourceID` |
| `guid` | Feature Guid | GUID |  |
| `errorcode` | Error code | BigInteger |  |
| `errormessage` | Error message | String(512) |  |
| `creationdate` | Creation date | Date |  |
| `creator` | Creator | String(255) |  |
| `lastupdate` | Last update | Date |  |
| `updatedby` | Updated by | String(255) |  |
| `globalid` | Global ID | GlobalID |  |
| `Shape__Area` | Shape Area | Double |  |
| `Shape__Length` | Shape Length | Double |  |

Subtype `status` — domain per subtype:

| Kode | Subtype | Domain per field |
| --- | --- | --- |
| 0 | Disabled |  |
| 1 | Dirty |  |
| 2 | Error |  |
| 3 | Dirty and Error |  |
| 4 | Subnetwork Error |  |

### 12 · Structure Junction Object

Geometri: tabel · Record: 0 · Subtype field: `ASSETGROUP` · Display field: `ASSETGROUP`

| Field | Alias | Tipe | Domain |
| --- | --- | --- | --- |
| `objectid` | Object ID | OID |  |
| `assetgroup` | Asset group | Integer |  |
| `assettype` | Asset type | SmallInteger |  |
| `associationstatus` | Association status | SmallInteger | `Network_146_AssociationStatus` |
| `subnetworkname` | Supported subnetwork name | String(2000) |  |
| `globalid` | Global ID | GlobalID |  |
| `creationdate` | Creation date | Date |  |
| `creator` | Creator | String(255) |  |
| `lastupdate` | Last update | Date |  |
| `updatedby` | Updated by | String(255) |  |

Subtype `ASSETGROUP` — domain per subtype:

| Kode | Subtype | Domain per field |
| --- | --- | --- |
| 0 | Unknown | assettype: `Network_146_UnknownAssetType` |

### 13 · Structure Edge Object

Geometri: tabel · Record: 0 · Subtype field: `ASSETGROUP` · Display field: `ASSETGROUP`

| Field | Alias | Tipe | Domain |
| --- | --- | --- | --- |
| `objectid` | Object ID | OID |  |
| `assetgroup` | Asset group | Integer |  |
| `assettype` | Asset type | SmallInteger |  |
| `associationstatus` | Association status | SmallInteger | `Network_146_AssociationStatus` |
| `subnetworkname` | Supported subnetwork name | String(2000) |  |
| `flowdirection` | Flow direction | SmallInteger | `Network_146_FlowDirection` |
| `globalid` | Global ID | GlobalID |  |
| `creationdate` | Creation date | Date |  |
| `creator` | Creator | String(255) |  |
| `lastupdate` | Last update | Date |  |
| `updatedby` | Updated by | String(255) |  |

Subtype `ASSETGROUP` — domain per subtype:

| Kode | Subtype | Domain per field |
| --- | --- | --- |
| 0 | Unknown | assettype: `Network_146_UnknownAssetType` |

### 14 · Water Junction Object

Geometri: tabel · Record: 0 · Subtype field: `ASSETGROUP` · Display field: `ASSETGROUP`

| Field | Alias | Tipe | Domain |
| --- | --- | --- | --- |
| `objectid` | Object ID | OID |  |
| `assetgroup` | Asset group | Integer |  |
| `assettype` | Asset type | SmallInteger |  |
| `associationstatus` | Association status | SmallInteger | `Network_146_AssociationStatus` |
| `issubnetworkcontroller` | Is subnetwork controller | SmallInteger | `Network_146_IsSubnetworkController` |
| `isconnected` | Is connected | SmallInteger | `Network_146_IsConnected` |
| `subnetworkcontrollername` | Subnetwork controller name | String(2000) |  |
| `tiername` | Tier name | SmallInteger | `Network_146_TierName` |
| `tierrank` | Tier rank | Integer |  |
| `terminalconfiguration` | Terminal path | String(128) |  |
| `globalid` | Global ID | GlobalID |  |
| `cpsubnetworkname` | CP subnetwork name | String(2000) |  |
| `supportedsubnetworkname` | Supported subnetwork name | String(2000) |  |
| `supportingsubnetworkname` | Supporting subnetwork name | String(2000) |  |
| `systemsubnetworkname` | System subnetwork name | String(2000) |  |
| `pressuresubnetworkname` | Pressure subnetwork name | String(2000) |  |
| `isolationsubnetworkname` | Isolation subnetwork name | String(2000) |  |
| `dmasubnetworkname` | DMA subnetwork name | String(2000) |  |
| `creationdate` | Creation date | Date |  |
| `creator` | Creator | String(255) |  |
| `lastupdate` | Last update | Date |  |
| `updatedby` | Updated by | String(255) |  |

Subtype `ASSETGROUP` — domain per subtype:

| Kode | Subtype | Domain per field |
| --- | --- | --- |
| 0 | Unknown | assettype: `Network_146_UnknownAssetType` |

### 15 · Water Edge Object

Geometri: tabel · Record: 0 · Subtype field: `ASSETGROUP` · Display field: `ASSETGROUP`

| Field | Alias | Tipe | Domain |
| --- | --- | --- | --- |
| `objectid` | Object ID | OID |  |
| `assetgroup` | Asset group | Integer |  |
| `assettype` | Asset type | SmallInteger |  |
| `associationstatus` | Association status | SmallInteger | `Network_146_AssociationStatus` |
| `isconnected` | Is connected | SmallInteger | `Network_146_IsConnected` |
| `flowdirection` | Flow direction | SmallInteger | `Network_146_FlowDirection` |
| `globalid` | Global ID | GlobalID |  |
| `cpsubnetworkname` | CP subnetwork name | String(2000) |  |
| `supportedsubnetworkname` | Supported subnetwork name | String(2000) |  |
| `supportingsubnetworkname` | Supporting subnetwork name | String(2000) |  |
| `systemsubnetworkname` | System subnetwork name | String(2000) |  |
| `pressuresubnetworkname` | Pressure subnetwork name | String(2000) |  |
| `isolationsubnetworkname` | Isolation subnetwork name | String(2000) |  |
| `dmasubnetworkname` | DMA subnetwork name | String(2000) |  |
| `creationdate` | Creation date | Date |  |
| `creator` | Creator | String(255) |  |
| `lastupdate` | Last update | Date |  |
| `updatedby` | Updated by | String(255) |  |

Subtype `ASSETGROUP` — domain per subtype:

| Kode | Subtype | Domain per field |
| --- | --- | --- |
| 0 | Unknown | assettype: `Network_146_UnknownAssetType` |

## tiger — Water Main Leak and Failure Map

Service: https://services8.arcgis.com/mpSDBlkEzjS62WgX/arcgis/rest/services/Water_Main_Leak_and_Failure_Map_WFL1/FeatureServer

### 1 · LeakEvent

Geometri: Point · Record: 26 · Display field: `event_id`

| Field | Alias | Tipe | Domain |
| --- | --- | --- | --- |
| `OBJECTID` | OBJECTID | OID |  |
| `GlobalID` | GlobalID | GlobalID |  |
| `event_id` | Event ID | String(50) |  |
| `asset_globalid` | WaterLine GlobalID | GUID |  |
| `asset_id` | Asset ID | String(64) |  |
| `event_date` | Event Date | Date |  |
| `reported_date` | Reported Date | Date |  |
| `repair_date` | Repair Date | Date |  |
| `event_type` | Event Type | SmallInteger | `AN_EventType` |
| `failure_mode` | Failure Mode | String(50) |  |
| `severity` | Severity | SmallInteger | `AN_Severity` |
| `estimated_loss_m3` | Estimated Water Loss (m3) | Double |  |
| `repair_cost_idr` | Repair Cost (IDR) | Double |  |
| `outage_minutes` | Outage Duration (minutes) | Integer |  |
| `customers_affected` | Customers Affected | Integer |  |
| `source_system` | Source System | String(50) |  |
| `data_quality` | Data Quality | SmallInteger | `AN_DataQuality` |
| `remarks` | Remarks | String(500) |  |

### 3 · PipeConditionSnapshot

Geometri: tabel · Record: 92 · Display field: `subnetwork_name`

| Field | Alias | Tipe | Domain |
| --- | --- | --- | --- |
| `OBJECTID` | OBJECTID | OID |  |
| `GlobalID` | GlobalID | GlobalID |  |
| `asset_globalid` | WaterLine GlobalID | GUID |  |
| `analysis_run_id` | Analysis Run ID | GUID |  |
| `analysis_date` | Analysis Date | Date |  |
| `install_date` | Install Date | Date |  |
| `age_years` | Asset Age (years) | Double |  |
| `failure_event` | Failure Event 0/1 | SmallInteger | `AN_YesNo` |
| `event_age_years` | Age at Event or Censoring | Double |  |
| `material_code` | Material Code | String(50) |  |
| `diameter_mm` | Diameter (mm) | Double |  |
| `length_m` | Length (m) | Double |  |
| `pressure_class` | Pressure Class | String(30) |  |
| `operating_pressure_kpa` | Operating Pressure (kPa) | Double |  |
| `soil_corrosivity` | Soil Corrosivity Class | SmallInteger |  |
| `road_class` | Road Class | String(30) |  |
| `leak_count_5y` | Leak Count - 5 Years | Integer |  |
| `days_since_last_leak` | Days Since Last Leak | Integer |  |
| `repair_count` | Repair Count | Integer |  |
| `avg_pressure_kpa` | Average Pressure (kPa) | Double |  |
| `pressure_variance` | Pressure Variance | Double |  |
| `criticality_class` | Criticality Class | SmallInteger |  |
| `dma_id` | DMA ID | String(30) |  |
| `subnetwork_name` | Subnetwork Name | String(64) |  |
| `shape_length_m` | Pipe Length (m) | Double |  |
| `asset_group` | Asset Group | SmallInteger |  |
| `asset_type` | Asset Type | SmallInteger |  |
| `asset_id` | Asset ID | String(64) |  |
| `first_event_date` | First Failure Date | Date |  |
| `latest_event_date` | Latest Failure Date | Date |  |
| `event_count_total` | Total Event Count | Integer |  |

### 4 · PipeConditionSnapshot_EstimateTimeToEvent

Geometri: tabel · Record: 92 · Display field: `HTML_CHART`

| Field | Alias | Tipe | Domain |
| --- | --- | --- | --- |
| `OBJECTID` | OBJECTID | OID |  |
| `SOURCE_ID` | SOURCE_ID | Integer |  |
| `event_age_years` | Age at Event or Censoring | Double |  |
| `failure_event` | Failure Event 0/1 | SmallInteger | `AN_YesNo` |
| `diameter_mm` | Diameter (mm) | Double |  |
| `length_m` | Length (m) | Double |  |
| `MED_TIME` | Median Time to Event | Double |  |
| `PERC_5` | 5th Percentile | Double |  |
| `PERC_10` | 10th Percentile | Double |  |
| `PERC_25` | 25th Percentile | Double |  |
| `PERC_75` | 75th Percentile | Double |  |
| `PERC_90` | 90th Percentile | Double |  |
| `PERC_95` | 95th Percentile | Double |  |
| `DEV_RESID` | Deviance Residual | Double |  |
| `HTML_CHART` | Time to Event Chart | String(1310) |  |

### 5 · PipeFailurePrediction

Geometri: Polyline · Record: 69 · Display field: `model_name`

| Field | Alias | Tipe | Domain |
| --- | --- | --- | --- |
| `OBJECTID` | OBJECTID | OID |  |
| `GlobalID` | GlobalID | GlobalID |  |
| `asset_globalid` | WaterLine GlobalID | GUID |  |
| `asset_id` | Asset ID | String(64) |  |
| `analysis_run_id` | Analysis Run ID | GUID |  |
| `analysis_date` | Prediction Date | Date |  |
| `pred_time_years` | Predicted Additional Time to Failure (years) | Double |  |
| `pred_failure_date` | Indicative Failure Date | Date |  |
| `risk_horizon` | Risk Horizon | SmallInteger | `AN_RiskHorizon` |
| `model_residual` | Model Residual | Double |  |
| `reliability_flag` | Reliability Flag | SmallInteger | `AN_Reliability` |
| `failure_history` | Historical Failure 0/1 | SmallInteger | `AN_YesNo` |
| `pred_rank_pct` | Prediction Risk Percentile | Double |  |
| `model_name` | Model Name | String(80) |  |
| `model_version` | Model Version | String(30) |  |
| `scenario` | Scenario | String(50) |  |
| `Shape__Length` | Shape__Length | Double |  |

Subtype `risk_horizon` — domain per subtype:

| Kode | Subtype | Domain per field |
| --- | --- | --- |
| 1 | Less than 1 year |  |
| 2 | 1-3 years |  |
| 3 | 3-5 years |  |
| 4 | More than 5 years |  |

## tiger — Water Consumption Analytics Map

Service: https://services8.arcgis.com/mpSDBlkEzjS62WgX/arcgis/rest/services/Water_Consumption_Analytics_Map_WFL1/FeatureServer

### 0 · ConsumptionProfileAverage_2026_Annual_ClustersOutliers

Geometri: Point · Record: 144 · Display field: `COType`

| Field | Alias | Tipe | Domain |
| --- | --- | --- | --- |
| `OBJECTID` | OBJECTID | OID |  |
| `SOURCE_ID` | SOURCE_ID | Integer |  |
| `avg_total_m3` | Average Monthly Consumption (m3) | Double |  |
| `LMiIndex` | LMiIndex KNN 8 RS | Double |  |
| `LMiZScore` | LMiZScore KNN 8 RS | Double |  |
| `LMiPValue` | LMiPValue KNN 8 RS | Double |  |
| `COType` | COType KNN 8 RS | String(2) |  |
| `NNeighbors` | NNeighbors KNN 8 RS | Integer |  |
| `ZTransform` | ZTransform KNN 8 RS | Double |  |
| `SpatialLag` | SpatialLag KNN 8 RS | Double |  |

Subtype `COType` — domain per subtype:

| Kode | Subtype | Domain per field |
| --- | --- | --- |
| HH | High-High cluster |  |
| HL | High-Low outlier |  |
| LH | Low-High outlier |  |
| LL | Low-Low cluster |  |
|  | Not significant |  |
| null | Not significant |  |
| NN | No neighbors |  |

### 3 · ConsumptionProfilePoint_2026

Geometri: Point · Record: 1728 · Display field: `asset_id`

| Field | Alias | Tipe | Domain |
| --- | --- | --- | --- |
| `OBJECTID` | OBJECTID | OID |  |
| `GlobalID` | GlobalID | GlobalID |  |
| `meter_globalid` | Service Connection GlobalID | GUID |  |
| `analysis_run_id` | Analysis Run ID | GUID |  |
| `asset_id` | Service Connection Asset ID | String(64) |  |
| `account_id` | Account ID | String(64) |  |
| `dma_id` | DMA ID | String(64) |  |
| `period_id` | Analysis Period | String(20) |  |
| `profile_date` | Profile Month | Date |  |
| `latitude` | Latitude | Double |  |
| `longitude` | Longitude | Double |  |
| `total_m3` | Total Consumption (m3) | Double |  |
| `daily_avg_m3` | Average Daily Consumption (m3) | Double |  |
| `peak_hour_m3` | Peak Hour Consumption (m3) | Double |  |
| `night_avg_m3` | Average Night Consumption (m3) | Double |  |
| `weekday_avg_m3` | Average Weekday Consumption (m3) | Double |  |
| `weekend_avg_m3` | Average Weekend Consumption (m3) | Double |  |
| `peak_factor` | Peak Factor | Double |  |
| `night_ratio` | Night Consumption Ratio | Double |  |
| `trend_pct` | Monthly Change (%) | Double |  |
| `anomaly_score` | Anomaly Score | Double |  |
| `pattern_class` | Consumption Pattern | SmallInteger |  |
| `data_completeness` | Data Completeness (%) | Double |  |


## Domain (coded value / range)

| Domain | Nilai |
| --- | --- |
| `AN_DataQuality` | 1 Confirmed; 2 Probable; 3 Estimated; 4 Unknown |
| `AN_EventType` | 1 Leak; 2 Burst; 3 Joint Failure; 4 Fitting Failure; 5 External Damage |
| `AN_Reliability` | 1 High; 2 Medium; 3 Low |
| `AN_RiskHorizon` | 1 Less than 1 year; 2 1-3 years; 3 3-5 years; 4 More than 5 years |
| `AN_Severity` | 1 Minor; 2 Moderate; 3 Major; 4 Critical |
| `AN_YesNo` | 0 No; 1 Yes |
| `Asset_Manager` | 1 Our Agency; 2 Private; 100 Other |
| `Asset_Owner` | 1 Our Agency; 2 Private; 100 Other |
| `Asset_Type_Structure_Boundary_Pipeline_Pipe_Vault` | 0 Unknown; 201 Vault |
| `Asset_Type_Structure_Boundary_Water_Pump_Station_Boundary` | 0 Unknown; 41 Pump Station; 42 Booster Station |
| `Asset_Type_Structure_Boundary_Water_Storage_Boundary` | 0 Unknown; 1 Reservoir; 2 Retention Area; 3 Storage Tank; 4 Tower; 5 Surge Tank; 6 Hydropneumatic Tank |
| `Asset_Type_Structure_Boundary_Water_Supply_Boundary` | 0 Unknown; 81 Treatment Plant; 82 Well; 83 Interconnect |
| `Asset_Type_Structure_Junction_Pipe_Access_Point` | 0 Unknown; 231 Manhole Cover; 232 Door; 233 Grate; 234 Hand Hole; 235 Lid |
| `Asset_Type_Structure_Junction_Pipeline_Anchor` | 0 Unknown; 41 Anchor |
| `Asset_Type_Structure_Junction_Pipeline_Pipe_Hanger` | 0 Unknown; 121 Constant Spring; 122 Rigid; 123 Variable Spring |
| `Asset_Type_Structure_Junction_Pipeline_Pipe_Support` | 0 Unknown; 81 Pipe Stand; 82 Roller |
| `Asset_Type_Structure_Junction_Pipeline_Valve_Box` | 0 Unknown; 61 Curb Box; 62 Curb Box with Stationary Rod; 63 Roadway; 64 Valve Box; 65 Meter Box; 67 Blow Off |
| `Asset_Type_Structure_Junction_Pipeline_Vault` | 0 Unknown; 201 Vault; 202 Air Release; 203 Manhole |
| `Asset_Type_Structure_Line_Pipeline_Casing` | 0 Unknown; 1 Casing |
| `Asset_Type_Water_Assembly_Air_Vacuum_and_Air_Release` | 0 Unknown; 201 Air Vacuum and Air Release |
| `Asset_Type_Water_Assembly_Backflow` | 0 Unknown; 1 Double Check Detector; 2 Double Check Valve; 3 Reduced Pressure Detector; 4 Reduced Pressure Zone |
| `Asset_Type_Water_Assembly_Blow_Off` | 0 Unknown; 41 Automatic; 42 Manual |
| `Asset_Type_Water_Assembly_Horizontal_Valve` | 0 Unknown; 121 Operator Nut; 122 Operator Nut and Bypass Valve |
| `Asset_Type_Water_Assembly_Hydrant` | 0 Unknown; 241 Fire Hydrant |
| `Asset_Type_Water_Assembly_Meter_Station` | 0 Unknown; 81 Meter Station |
| `Asset_Type_Water_Assembly_Pressure_Reducing_Station` | 0 Unknown; 161 Pressure Reducing Station |
| `Asset_Type_Water_Device_Anode` | 0 Unknown; 901 ICCP; 902 Galvanic |
| `Asset_Type_Water_Device_Controller` | 0 Unknown; 121 Bypass Valve; 122 Operator Nut; 123 Post Indicator Valve |
| `Asset_Type_Water_Device_Filter` | 0 Unknown; 81 Strainer |
| `Asset_Type_Water_Device_Fire_Hydrant` | 0 Unknown; 321 Fire Hydrant |
| `Asset_Type_Water_Device_Flow_Valve` | 0 Unknown; 1 Air Gap; 2 Altitude; 3 Check |
| `Asset_Type_Water_Device_Flushing_and_Blow_Off` | 0 Unknown; 361 Automatic Flushing; 362 Fire Plug Valve; 363 Hydrant; 364 Post Hydrant; 365 Blow Off |
| `Asset_Type_Water_Device_Groundbed` | 0 Unknown; 911 Anode Bed |
| `Asset_Type_Water_Device_Injection_Facility` | 0 Unknown; 401 Chlorination; 402 Fluoridation |
| `Asset_Type_Water_Device_Monitoring` | 0 Unknown; 21 Observation Well; 22 Pressure Sensor; 23 Temperature Sensor; 24 Detection Meter |
| `Asset_Type_Water_Device_Outlet` | 0 Unknown; 641 Outlet; 642 Yard Hydrant |
| `Asset_Type_Water_Device_Pressure_Valve` | 0 Unknown; 201 Air and Vacuum; 202 Air Release; 203 Combination Air; 204 Pressure Limiting; 205 Pressure Reducing; 206 Pressure Release; 207 Pressure Sustaining; 208 Surge |
| `Asset_Type_Water_Device_Pump` | 0 Unknown; 281 Booster; 282 Chemical; 283 Primary |
| `Asset_Type_Water_Device_Rectifier` | 0 Unknown; 941 Rectifier |
| `Asset_Type_Water_Device_Service_Connection` | 0 Unknown; 61 Commercial; 62 Fire; 63 Industrial; 64 Irrigation; 65 Residential |
| `Asset_Type_Water_Device_Service_Meter` | 0 Unknown; 42 Commercial; 45 Industrial; 48 Residential; 49 Irrigation; 50 Fire |
| `Asset_Type_Water_Device_Service_Valve` | 0 Unknown; 161 Blow Off; 164 Hydrant; 171 Sampling; 174 Purge; 176 Service; 177 Flap |
| `Asset_Type_Water_Device_Station` | 0 Unknown; 241 Sample Station; 242 Pump Station |
| `Asset_Type_Water_Device_Storage` | 0 Unknown; 561 Reservoir; 562 Standpipe; 563 Storage Tank; 564 Tower; 565 Surge Tank; 566 Hydropneumatic Tank |
| `Asset_Type_Water_Device_Supply` | 0 Unknown; 601 Treatment Plant; 602 Well; 603 Interconnect |
| `Asset_Type_Water_Device_System_Meter` | 0 Unknown; 41 Bulk; 43 DMA; 44 Emergency Connection; 47 Pump Station |
| `Asset_Type_Water_Device_System_Valve` | 0 Unknown; 167 Isolation Zone; 169 Supply; 170 System; 172 Pressure Zone; 173 Bypass; 175 Interconnect |
| `Asset_Type_Water_Device_Test_Point` | 0 Unknown; 981 Test Point |
| `Asset_Type_Water_Junction_Fitting` | 0 Unknown; 41 Corporation Stop; 42 Coupling; 43 Cross; 44 Elbow; 45 End Cap; 46 Expansion Joint; 47 Flange; 48 Plug; 49 Reducer; 50 Reducing Cross; 51 Reducing Tee; 52 Saddle; 53 Screw; 54 Sleeve; 55 Tap; 56 Tapping Saddle; 57 Tee; 58 Transition; 59 Weld; 60 Wye; 61 Clamp; 62 Tapping Sleeve |
| `Asset_Type_Water_Junction_Insulation_Junction` | 0 Unknown; 941 Flange Insert |
| `Asset_Type_Water_Junction_Wire_Junction` | 0 Unknown; 901 Bond Junction; 902 Test Lead |
| `Asset_Type_Water_Line_Bonding_Line` | 0 Unknown; 941 Wire; 942 Strap |
| `Asset_Type_Water_Line_Rectifier_Cable` | 0 Unknown; 961 Rectifier Cable |
| `Asset_Type_Water_Line_Service` | 0 Unknown; 11 Residential Service; 12 Commercial Service; 13 Industrial Service; 14 Fire Service; 15 Hydrant Service; 16 Irrigation Service; 17 Sampling Service; 18 Blow Off Service; 19 Air and Vacuum Service |
| `Asset_Type_Water_Line_Test_Lead_Wire` | 0 Unknown; 901 Aqua; 902 Blue; 903 Forest; 904 Green; 905 Lavender; 906 Orange; 907 Pink; 908 Red; 909 Yellow; 910 Purple |
| `Asset_Type_Water_Line_Water_Main` | 0 Unknown; 1 Transmission Main; 2 Distribution Main; 3 Production; 4 Drain; 5 Overflow |
| `Bonded_Insulated` | 1 Bonded; 2 Insulated |
| `Boolean` | 0 False; 1 True |
| `CP_Anode_Material_short` | 0 Unknown; 11 Carbon-Graphite; 12 Cast Iron; 13 Galvanic; 14 Graphite; 15 Magnesium; 16 Magnesium (High Grade B); 17 Magnesium (High Potential); 18 Mixed Metal Oxide; 19 Scrap Steel; 20 Zinc |
| `CP_Anode_Weight` | 0 Unknown; 0.75 3/4 lb; 1 1 lb; 1.5 1 1/2 lb; 3 3 lb; 5 5 lb; 9 9 lb; 17 17 lb; 20 20 lb; 32 32 lb; 48 48 lb |
| `CP_Rectifier_Cooling_Method` | 0 Unknown; 21 Fan Cooling; 22 Convection Cooling; 23 System Cooling; 24 Assisted Cooling |
| `CP_Rectifier_Manufacturer_int` | 0 Unknown; 80 Goodall; 81 Kerotest; 82 Rockwell; 83 R.W. Lyall |
| `CP_Test_Point_Wire_Count` | 0 Unknown; 1 1; 2 2; 3 3; 4 4; 5 5; 6 6; 7 7; 8 8 |
| `CP_Traceability` | 1 Traceable; 2 Not Traceable |
| `CP_Wire_Gauge` | 0 Unknown; 4 4; 8 8 |
| `Groundbed_Depth` | 0 Unknown; 1 Shallow; 2 Deep |
| `Lifecycle_Combined` | 0 Unknown; 1 Proposed; 2 Approved; 3 Proposed and Approved; 4 Under Construction; 6 Approved and Under Construction; 7 Proposed, Approved and Under Construction; 8 In Service; 12 In Service and Under Construction; 14 In Service, Under Construction, and Approved; 15 In Service, Under Construction, Approved and Proposed; 16 To Be Retired; 24 In Service and To Be Retired; 32 Abandoned; 64 Retired; 128 Removed; 256 Out of Service |
| `Lifecycle_Status` | 0 Unknown; 1 Proposed; 2 Approved; 4 Under Construction; 8 In Service; 16 To Be Retired; 32 Abandoned; 64 Retired; 128 Removed; 256 Out of Service |
| `Network_146_AssociationStatus` | 0 None; 1 Container; 2 Structure; 4 Content; 5 Content and Container; 6 Content and Structure; 8 Attachment; 9 Attachment and Container; 10 Attachment and Structure; 12 Attachment and Content; 13 Attachment and Content and Container; 14 Attachment and Content and Structure; 16 Visible Content; 17 Visible Content and Container; 18 Visible Content and Structure; 24 Visible Content and Attachment; 25 Visible Content and Attachment and Container; 26 Visible Content and Attachment and Structure; 32 Connectivity; 33 Connectivity and Container; 34 Connectivity and Structure; 36 Connectivity and Content; 37 Connectivity and Content and Container; 38 Connectivity and Content and Structure; 40 Connectivity and Attachment; 41 Connectivity and Attachment and Container; 42 Connectivity and Attachment and Structure; 44 Connectivity and Attachment and Content; 45 Connectivity and Attachment and Content and Container; 46 Connectivity and Attachment and Content and Structure; 48 Connectivity and Visible Content; 49 Connectivity and Visible Content and Container; 50 Connectivity and Visible Content and Structure; 56 Connectivity and Visible Content and Attachment; 57 Connectivity and Visible Content and Attachment and Container; 58 Connectivity and Visible Content and Attachment and Structure |
| `Network_146_FeatureSourceID` | 0 Unknown; 1 Association; 2 System Junction; 3 System Junction Object; 4 Structure Junction; 5 Structure Line; 6 Structure Boundary; 7 Structure Junction Object; 8 Structure Edge Object; 9 Water Device; 10 Water Line; 11 Water Assembly; 12 Water Junction; 13 Water Network; 14 Water Junction Object; 15 Water Edge Object |
| `Network_146_FlowDirection` | 1 With digitized; 2 Against digitized; 3 Indeterminate |
| `Network_146_IsConnected` | 0 False; 1 True; 2 Unknown |
| `Network_146_IsDirty` | 0 Clean; 1 Dirty; 2 Invalid |
| `Network_146_IsSubnetworkController` | 0 False; 1 True |
| `Network_146_TerminalNames` | 0 None; 1 Single Terminal; 2 High Pressure In; 3 Low Pressure Out; 4 Low Pressure In; 5 High Pressure Out; 6 Inlet Port; 7 Outlet Port; 8 Port One; 9 Port Two; 10 Terminal One; 11 Terminal Two; 12 Terminal Three; 13 Terminal Four; 14 Terminal Five; 15 Terminal Six; 16 Terminal Seven; 17 Terminal Eight |
| `Network_146_TierName` | 0 Unknown; 1 Water Cathodic Protection; 2 Water System; 3 Water Pressure; 4 Water Isolation; 5 Water District Metered Areas (DMAs) |
| `Network_146_UnknownAssetType` | 0 Unknown |
| `Pipe_Access_Point_Depth` | 0 Unknown; 24 24"; 30 30"; 36 36"; 42 42"; 48 48" |
| `Pipe_Access_Point_Size` | 0 Unknown; 24 24"; 26 26"; 222 22 1/4"; 227 22 3/4"; 237 23 3/4"; 255 25 1/2"; 316 31 9/16"; 357 35 3/4"; 360 36"; 370 37" |
| `Pipeline_Casing_Diameter` | 0 Unknown; 4 4; 6 6; 8 8; 10 10; 12 12; 14 14; 16 16; 18 18; 20 20; 22 22; 24 24; 26 26; 28 28; 30 30; 32 32; 34 34; 36 36; 40 40; 42 42; 44 44; 46 46; 48 48 |
| `Pipeline_Casing_Fill_Type` | 0 Unknown; 1 Grout; 2 Pea Gravel; 3 Sand |
| `Pipeline_Valve_Close_Direction` | 0 Counter Clockwise; 1 Clockwise |
| `Pipeline_Valve_Status` | 0 Closed; 1 Open |
| `Spatial_Confidence` | 0 Unknown; 1 High; 2 Medium; 3 Low |
| `Spatial_Source` | 0 Unknown; 1 As-Built; 2 CAD; 3 Digitized; 4 GPS/GNSS; 5 Field Sketch |
| `Symbol_Rotation` | range 0 – 359 |
| `Water_Diameter` | 0 Unknown; 0.5 1/2"; 0.75 3/4"; 1 1"; 1.25 1 1/4"; 1.5 1 1/2"; 2 2"; 2.5 2 1/2"; 3 3"; 4 4"; 6 6"; 8 8"; 10 10"; 12 12"; 14 14"; 15 15"; 16 16"; 18 18"; 20 20"; 24 24"; 30 30"; 36 36"; 40 40"; 42 42"; 48 48"; 54 54"; 60 60"; 66 66"; 72 72"; 75 75" |
| `Water_Fire_Hydrant_Manufacturer` | 0 Unknown; 60 American Darling; 61 Clow Corporation; 62 Corey; 63 Dresser; 64 Eddy; 65 Iowa Valve; 66 Kennedy Valve; 67 M&H Valve; 68 Mueller Company; 69 Traverse City; 70 US Pipe; 71 Waterous; 72 Wood-Matthews; 73 Other |
| `Water_Fitting_Diameter` | 0 Unknown; 0.25 1/4"; 0.375 3/8"; 0.5 1/2"; 0.625 5/8"; 0.75 3/4"; 1 1"; 1.125 1 1/8"; 1.25 1 1/4"; 1.375 1 3/8"; 1.5 1 1/2"; 1.875 1 7/8"; 2 2"; 2.5 2 1/2"; 3 3"; 4 4"; 5 5"; 5.5 5 1/2"; 6 6"; 8 8"; 10 10"; 12 12"; 14 14"; 16 16"; 18 18"; 20 20"; 24 24"; 26 26"; 30 30"; 36 36"; 40 40"; 48 48"; 1000 1" x 1/2"; 1001 1" x 5/8"; 1002 1" x 3/4"; 1003 1 1/4" x 1/2"; 1004 1 1/4" x 5/8"; 1005 1 1/4" x 3/4"; 1006 1 1/4" x 7/8"; 1007 1 1/4" x 1"; … (103 nilai) |
| `Water_Hydrant_Nozzle_Diameter` | 0 Unknown; 2.5 2 1/2"; 4.5 4 1/2"; 5 5"; 6 6"; 4 4"; 5.25 5 1/4" |
| `Water_Hydrant_Service_Diameter` | 0 Unknown; 4 4"; 4.5 4 1/2"; 5.25 5 1/4"; 6 6"; 8 8"; 10 10" |
| `Water_Main_Diameter` | 0 Unknown; 4 4"; 6 6"; 8 8"; 10 10"; 12 12"; 14 14"; 15 15"; 16 16"; 18 18"; 20 20"; 24 24"; 30 30"; 36 36"; 40 40"; 42 42"; 48 48"; 54 54"; 60 60"; 66 66"; 72 72"; 75 75" |
| `Water_Main_Material` | 0 Unknown; 81 Asbestos Cement - AC; 82 Brick - BR; 83 Cast Iron - CAS; 84 Copper - COP; 85 Concrete (Non-Reinforced) - CP; 86 Concrete Segments (Bolted) - CSB; 87 Concrete Segments (Unbolted) - CSU; 88 Ductile Iron - DIP; 89 Galvanized Pipe - GP; 90 Pitch Fiber (Orangeburg) - OB; 91 Plastic/Steel Composite - PSC; 92 Polyethylene - PE; 93 Polypropylene - PP; 94 Polyvinyl Chloride - PVC; 95 Steel - SP; 96 Transite - TTE; 97 Wood - WD; 98 Pre-stressed Concrete Cylinder Pipe - PCCP; 99 Pre-stressed Concrete Embedded Cylinder Pipe AWWA C-301 - PCPE; 100 Pre-stressed Concrete Lined Cylinder Pipe AWWA C-301 - PCPL; 101 Steel Cylinder Reinforced Concrete Pipe - SRC; 102 High Density Polyethylene - HDPE; 103 Unreinforced Concrete Pipe - URC; 104 Fiberglass Reinforced Pipe - FRP; 105 Reinforced Concrete Pipe - RCP; 106 Corrugated Pipe - CORR; 107 Plastic - PLA; 108 Non-Plastic - NPLA |
| `Water_Meter_Diameter` | 0 Unknown; 0.75 3/4"; 1 1"; 1.25 1 1/4"; 1.5 1 1/2"; 2 2"; 2.25 2 1/4"; 2.5 2 1/2"; 3 3"; 4 4"; 4.5 4 1/2"; 5.25 5 1/4"; 6 6"; 8 8"; 10 10"; 0.5 1/2"; 0.625 5/8"; 12 12"; 14 14"; 15 15"; 16 16"; 18 18"; 20 20"; 24 24" |
| `Water_Pump_Diameter` | 0 Unknown; 4 4"; 6 6"; 8 8"; 10 10"; 12 12"; 14 14"; 15 15"; 16 16"; 18 18"; 20 20"; 24 24"; 36 36"; 48 48" |
| `Water_Pump_Type` | 0 Unknown; 40 Axial Flow; 41 Centrifugal; 42 Jet; 43 Reciprocating; 44 Rotary; 45 Turbine |
| `Water_Service_Diameter` | 0 Unknown; 0.5 1/2"; 0.75 3/4"; 1 1"; 1.25 1 1/4"; 1.5 1 1/2"; 2 2"; 2.25 2 1/4"; 2.5 2 1/2"; 3 3"; 4 4"; 4.5 4 1/2"; 5.25 5 1/4"; 6 6"; 8 8"; 10 10" |
| `Water_Service_Material` | 0 Unknown; 83 Cast Iron - CAS; 84 Copper - COP; 88 Ductile Iron - DIP; 94 Polyvinyl Chloride - PVC; 109 Lead - LP |
| `Water_Type` | 0 Unknown; 1 Potable; 2 Irrigation; 3 Fire; 4 Raw; 5 Intermediate; 6 Finished |
| `Water_Valve_Type` | 0 Unknown; 20 Ball; 21 Butterfly; 22 Cone; 23 Gate; 24 Plug |
| `Water_Well_Diameter` | 0 Unknown; 10 10"; 14 14"; 16 16"; 18 18"; 20 20"; 30 30" |
| `Yes_No` | 0 Unknown; 1 Yes; 2 No |
