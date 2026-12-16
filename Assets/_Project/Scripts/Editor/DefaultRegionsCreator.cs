#if UNITY_EDITOR
using System.IO;
using UnityEditor;
using UnityEngine;
using TurkiyeKosusu.Core;
using TurkiyeKosusu.World;

namespace TurkiyeKosusu.Editor
{
    /// <summary>
    /// Unity Editör içinden tek tıkla Türkiye'nin 7 bölgesi için varsayılan RegionData
    /// ScriptableObject varlıklarını oluşturur.
    /// </summary>
    public static class DefaultRegionsCreator
    {
        private const string OutputFolder = "Assets/_Project/Data/Regions";

        private readonly struct RegionPreset
        {
            public readonly string FileName;
            public readonly RegionType Type;
            public readonly string DisplayName;
            public readonly string Subtitle;
            public readonly float DurationMeters;
            public readonly Color SkyColor;
            public readonly Color FogColor;
            public readonly float FogDensity;
            public readonly Color SunColor;

            public RegionPreset(
                string fileName,
                RegionType type,
                string displayName,
                string subtitle,
                float durationMeters,
                Color skyColor,
                Color fogColor,
                float fogDensity,
                Color sunColor)
            {
                FileName = fileName;
                Type = type;
                DisplayName = displayName;
                Subtitle = subtitle;
                DurationMeters = durationMeters;
                SkyColor = skyColor;
                FogColor = fogColor;
                FogDensity = fogDensity;
                SunColor = sunColor;
            }
        }

        private static readonly RegionPreset[] Presets =
        {
            new RegionPreset("01_Marmara", RegionType.Marmara, "Marmara - İstanbul", "İstiklal Caddesi & Boğaz", 750f,
                new Color(0.28f, 0.65f, 0.95f), new Color(0.75f, 0.87f, 0.96f), 0.005f, new Color(1.00f, 0.96f, 0.88f)),
            new RegionPreset("02_IcAnadolu", RegionType.IcAnadolu, "İç Anadolu - Kapadokya", "Peri Bacaları & Balonlar", 750f,
                new Color(0.95f, 0.68f, 0.42f), new Color(0.95f, 0.80f, 0.65f), 0.006f, new Color(1.00f, 0.86f, 0.68f)),
            new RegionPreset("03_Karadeniz", RegionType.Karadeniz, "Karadeniz - Yaylalar", "Sisli Dağlar & Kemençe", 750f,
                new Color(0.36f, 0.50f, 0.56f), new Color(0.58f, 0.68f, 0.66f), 0.014f, new Color(0.80f, 0.88f, 0.90f)),
            new RegionPreset("04_Ege", RegionType.Ege, "Ege - Antik Kentler", "Mermer Sütunlar & Zeytinlik", 750f,
                new Color(0.30f, 0.72f, 0.96f), new Color(0.80f, 0.90f, 0.95f), 0.005f, new Color(1.00f, 0.95f, 0.84f)),
            new RegionPreset("05_Akdeniz", RegionType.Akdeniz, "Akdeniz - Turkuaz Sahil", "Palmiyeler & Sahil Yolu", 750f,
                new Color(0.18f, 0.78f, 0.94f), new Color(0.74f, 0.93f, 0.96f), 0.004f, new Color(1.00f, 0.92f, 0.76f)),
            new RegionPreset("06_DoguAnadolu", RegionType.DoguAnadolu, "Doğu Anadolu - Kış Geçidi", "Doğu Ekspresi & Ağrı Dağı", 750f,
                new Color(0.66f, 0.80f, 0.92f), new Color(0.88f, 0.93f, 0.98f), 0.010f, new Color(0.92f, 0.96f, 1.00f)),
            new RegionPreset("07_GuneydoguAnadolu", RegionType.GuneydoguAnadolu, "Güneydoğu Anadolu", "Taş Konaklar & Tarih", 750f,
                new Color(0.92f, 0.62f, 0.36f), new Color(0.93f, 0.78f, 0.60f), 0.006f, new Color(1.00f, 0.84f, 0.60f))
        };

        [MenuItem("Turkiye Kosusu/7 Bolge Assetlerini Olustur")]
        public static void CreateAllRegionAssets()
        {
            if (!Directory.Exists(OutputFolder))
            {
                Directory.CreateDirectory(OutputFolder);
            }

            foreach (RegionPreset preset in Presets)
            {
                string assetPath = $"{OutputFolder}/{preset.FileName}.asset";
                RegionData existing = AssetDatabase.LoadAssetAtPath<RegionData>(assetPath);
                RegionData data = existing != null ? existing : ScriptableObject.CreateInstance<RegionData>();

                data.RegionType = preset.Type;
                data.DisplayName = preset.DisplayName;
                data.Subtitle = preset.Subtitle;
                data.DurationMeters = preset.DurationMeters;
                data.SkyBackgroundColor = preset.SkyColor;
                data.FogColor = preset.FogColor;
                data.FogDensity = preset.FogDensity;
                data.SunLightColor = preset.SunColor;

                if (existing == null)
                {
                    AssetDatabase.CreateAsset(data, assetPath);
                }
                else
                {
                    EditorUtility.SetDirty(data);
                }
            }

            AssetDatabase.SaveAssets();
            AssetDatabase.Refresh();
            Debug.Log("[Turkiye Kosusu] 7 coğrafi bölge için RegionData varlıkları oluşturuldu.");
        }
    }
}
#endif
