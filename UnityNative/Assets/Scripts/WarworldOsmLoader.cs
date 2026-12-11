using System;
using System.Collections;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using UnityEngine;
using UnityEngine.Networking;
using UnityEngine.Rendering;

public class WarworldOsmLoader : MonoBehaviour
{
    const double CenterLat = 46.73464;
    const double CenterLon = 0.30899;
    const string OverpassUrl = "https://overpass-api.de/api/interpreter";
    const string CacheFile = "warworld-vendeuvre-osm-v1.json";
    WarworldBootstrap owner;

    [Serializable] class OsmResponse { public OsmElement[] elements; }
    [Serializable] class OsmElement
    {
        public long id;
        public string type;
        public OsmTags tags;
        public OsmPoint[] geometry;
    }
    [Serializable] class OsmTags
    {
        public string building;
        public string height;
        public string levels;
        public string building_levels;
        public string highway;
        public string name;
    }
    [Serializable] class OsmPoint { public float lat; public float lon; }

    public void Init(WarworldBootstrap bootstrap)
    {
        owner = bootstrap;
        StartCoroutine(LoadWorld());
    }

    IEnumerator LoadWorld()
    {
        string cachePath = Path.Combine(Application.persistentDataPath,CacheFile);
        string json = null;
        if (File.Exists(cachePath))
        {
            try { json = File.ReadAllText(cachePath); }
            catch (Exception) { json = null; }
        }

        if (string.IsNullOrEmpty(json))
        {
            float latDelta = 220f / 111320f;
            float lonDelta = 220f / (111320f * Mathf.Cos((float)CenterLat * Mathf.Deg2Rad));
            string south = (CenterLat-latDelta).ToString("0.000000",CultureInfo.InvariantCulture);
            string north = (CenterLat+latDelta).ToString("0.000000",CultureInfo.InvariantCulture);
            string west = (CenterLon-lonDelta).ToString("0.000000",CultureInfo.InvariantCulture);
            string east = (CenterLon+lonDelta).ToString("0.000000",CultureInfo.InvariantCulture);
            string query = "[out:json][timeout:25];(way[\"building\"]("+south+","+west+","+north+","+east+");way[\"highway\"~\"primary|secondary|tertiary|residential|unclassified|service|living_street|pedestrian|footway\"]("+south+","+west+","+north+","+east+"););out geom;";
            using (UnityWebRequest request = new UnityWebRequest(OverpassUrl,"POST"))
            {
                byte[] body = System.Text.Encoding.UTF8.GetBytes("data="+UnityWebRequest.EscapeURL(query));
                request.uploadHandler = new UploadHandlerRaw(body);
                request.downloadHandler = new DownloadHandlerBuffer();
                request.SetRequestHeader("Content-Type","application/x-www-form-urlencoded; charset=UTF-8");
                request.timeout = 35;
                yield return request.SendWebRequest();
                if (request.result == UnityWebRequest.Result.Success)
                {
                    json = request.downloadHandler.text;
                    try { File.WriteAllText(cachePath,json); } catch (Exception) { }
                }
            }
        }

        if (string.IsNullOrEmpty(json))
        {
            if (owner != null) owner.SetWorldMessage("Vendeuvre-du-Poitou · carte de secours hors ligne");
            yield break;
        }

        OsmResponse data = null;
        try { data = JsonUtility.FromJson<OsmResponse>(json); }
        catch (Exception) { data = null; }

        if (data == null || data.elements == null || data.elements.Length == 0)
        {
            if (owner != null) owner.SetWorldMessage("Carte OpenStreetMap indisponible · ville d'entraînement chargée");
            yield break;
        }

        GameObject root = BuildMap(data);
        if (root != null && owner != null)
        {
            owner.ReplaceWorldRoot(root);
            owner.SetWorldMessage("Vendeuvre-du-Poitou · données OpenStreetMap chargées");
        }
    }

    GameObject BuildMap(OsmResponse data)
    {
        GameObject root = new GameObject("Vendeuvre-du-Poitou · OpenStreetMap");
        Material ground = MakeMaterial(new Color(.22f,.24f,.22f));
        Material road = MakeMaterial(new Color(.10f,.115f,.12f));
        Material[] walls = {
            MakeMaterial(new Color(.53f,.52f,.47f)),
            MakeMaterial(new Color(.43f,.47f,.49f)),
            MakeMaterial(new Color(.61f,.58f,.51f))
        };

        GameObject plane = GameObject.CreatePrimitive(PrimitiveType.Plane);
        plane.name = "OSM city terrain";
        plane.transform.SetParent(root.transform,false);
        plane.transform.localScale = new Vector3(48,1,48);
        plane.GetComponent<Renderer>().sharedMaterial = ground;

        List<Vector3> roadVertices = new List<Vector3>();
        List<int> roadTriangles = new List<int>();
        int buildingCount = 0;
        int roadCount = 0;

        foreach (OsmElement element in data.elements)
        {
            if (element == null || element.geometry == null || element.geometry.Length < 2) continue;
            string highway = element.tags != null ? element.tags.highway : null;
            string building = element.tags != null ? element.tags.building : null;

            if (!string.IsNullOrEmpty(highway))
            {
                float width = RoadWidth(highway);
                for (int i=1;i<element.geometry.Length;i++)
                {
                    Vector3 a = ToLocal(element.geometry[i-1]);
                    Vector3 b = ToLocal(element.geometry[i]);
                    AddRoadQuad(roadVertices,roadTriangles,a,b,width);
                }
                roadCount++;
            }
            else if (!string.IsNullOrEmpty(building))
            {
                if (BuildBuilding(root.transform,element,walls[buildingCount%walls.Length]))
                    buildingCount++;
            }
        }

        if (roadVertices.Count > 0)
        {
            Mesh mesh = new Mesh();
            mesh.name = "Combined OSM roads";
            if (roadVertices.Count > 65000) mesh.indexFormat = IndexFormat.UInt32;
            mesh.SetVertices(roadVertices);
            mesh.SetTriangles(roadTriangles,0);
            mesh.RecalculateNormals();
            GameObject roads = new GameObject("OpenStreetMap roads",typeof(MeshFilter),typeof(MeshRenderer));
            roads.transform.SetParent(root.transform,false);
            roads.GetComponent<MeshFilter>().sharedMesh = mesh;
            roads.GetComponent<MeshRenderer>().sharedMaterial = road;
        }

        if (buildingCount == 0 && roadCount == 0)
        {
            Destroy(root);
            return null;
        }

        return root;
    }

    bool BuildBuilding(Transform parent,OsmElement element,Material material)
    {
        List<Vector3> basePoints = new List<Vector3>();
        foreach (OsmPoint point in element.geometry)
        {
            Vector3 local = ToLocal(point);
            if (basePoints.Count == 0 || Vector3.Distance(basePoints[basePoints.Count-1],local) > .15f)
                basePoints.Add(local);
        }
        if (basePoints.Count > 2 && Vector3.Distance(basePoints[0],basePoints[basePoints.Count-1]) < .2f)
            basePoints.RemoveAt(basePoints.Count-1);
        if (basePoints.Count < 3) return false;

        float height = 6f;
        string rawHeight = element.tags != null ? element.tags.height : null;
        string rawLevels = element.tags != null ? (element.tags.levels ?? element.tags.building_levels) : null;
        if (!string.IsNullOrEmpty(rawHeight))
        {
            string cleaned = rawHeight.Replace("m","").Replace(" ","").Replace(",",".");
            if (float.TryParse(cleaned,NumberStyles.Float,CultureInfo.InvariantCulture,out float parsed))
                height = Mathf.Clamp(parsed,2.5f,55f);
        }
        else if (!string.IsNullOrEmpty(rawLevels) && float.TryParse(rawLevels,NumberStyles.Float,CultureInfo.InvariantCulture,out float levels))
            height = Mathf.Clamp(levels*3f,3f,48f);

        int n = basePoints.Count;
        List<Vector3> vertices = new List<Vector3>(n*2);
        for (int i=0;i<n;i++) vertices.Add(new Vector3(basePoints[i].x,.08f,basePoints[i].z));
        for (int i=0;i<n;i++) vertices.Add(new Vector3(basePoints[i].x,height,basePoints[i].z));
        List<int> triangles = new List<int>();
        for (int i=0;i<n;i++)
        {
            int j=(i+1)%n;
            int bi=i, bj=j, ti=i+n, tj=j+n;
            triangles.Add(bi); triangles.Add(ti); triangles.Add(bj);
            triangles.Add(bj); triangles.Add(ti); triangles.Add(tj);
            triangles.Add(bi); triangles.Add(bj); triangles.Add(ti);
            triangles.Add(bj); triangles.Add(tj); triangles.Add(ti);
        }
        for (int i=1;i<n-1;i++)
        {
            triangles.Add(n); triangles.Add(n+i); triangles.Add(n+i+1);
            triangles.Add(n); triangles.Add(n+i+1); triangles.Add(n+i);
        }

        Mesh mesh = new Mesh();
        mesh.name = "OSM building " + element.id;
        if (vertices.Count > 65000) mesh.indexFormat = IndexFormat.UInt32;
        mesh.SetVertices(vertices);
        mesh.SetTriangles(triangles,0);
        mesh.RecalculateNormals();
        GameObject building = new GameObject("Building " + element.id,typeof(MeshFilter),typeof(MeshRenderer),typeof(MeshCollider));
        building.transform.SetParent(parent,false);
        building.GetComponent<MeshFilter>().sharedMesh = mesh;
        building.GetComponent<MeshRenderer>().sharedMaterial = material;
        building.GetComponent<MeshCollider>().sharedMesh = mesh;
        return true;
    }

    Vector3 ToLocal(OsmPoint point)
    {
        float x = (float)((point.lon-CenterLon)*111320.0*Math.Cos(CenterLat*Math.PI/180.0));
        float z = (float)((point.lat-CenterLat)*111320.0);
        return new Vector3(x,0,z);
    }

    float RoadWidth(string highway)
    {
        switch (highway)
        {
            case "motorway": case "trunk": case "primary": return 7f;
            case "secondary": case "tertiary": return 5.5f;
            case "residential": case "unclassified": case "living_street": return 4.2f;
            case "service": return 3f;
            default: return 1.6f;
        }
    }

    void AddRoadQuad(List<Vector3> vertices,List<int> triangles,Vector3 start,Vector3 end,float width)
    {
        Vector3 direction=end-start;
        direction.y=0;
        float length=direction.magnitude;
        if (length < .25f) return;
        direction/=length;
        Vector3 side=Vector3.Cross(Vector3.up,direction)*(width*.5f);
        int index=vertices.Count;
        vertices.Add(start+side+Vector3.up*.055f);
        vertices.Add(start-side+Vector3.up*.055f);
        vertices.Add(end+side+Vector3.up*.055f);
        vertices.Add(end-side+Vector3.up*.055f);
        triangles.Add(index); triangles.Add(index+2); triangles.Add(index+1);
        triangles.Add(index+1); triangles.Add(index+2); triangles.Add(index+3);
    }

    Material MakeMaterial(Color color)
    {
        Material material = new Material(Shader.Find("Standard"));
        material.color = color;
        return material;
    }
}
