using UnityEngine;
using TurkiyeKosusu.Core;

namespace TurkiyeKosusu.World
{
    /// <summary>
    /// Türkiye'nin bir bölgesine ait yol parçalarını, atmosfer renklerini ve geçiş eşiklerini tutan veri varlığı.
    /// </summary>
    [CreateAssetMenu(fileName = "RegionData", menuName = "Turkiye Kosusu/Region Data")]
    public class RegionData : ScriptableObject
    {
        [Header("Bölge Kimliği")]
        public RegionType RegionType;
        public string DisplayName = "Marmara - İstanbul";
        public string Subtitle = "İstiklal Caddesi & Boğaz";

        [Header("Geçiş Uzunluğu")]
        [Tooltip("Bu bölgenin kaç metre boyunca devam edeceğini belirler.")]
        public float DurationMeters = 750f;

        [Header("Atmosfer ve Işıklandırma")]
        public Color SkyBackgroundColor = new Color(0.28f, 0.65f, 0.95f);
        public Color FogColor = new Color(0.75f, 0.87f, 0.96f);
        public float FogDensity = 0.006f;
        public Color SunLightColor = new Color(1f, 0.96f, 0.88f);

        [Header("Yol Parçaları (Prefabs)")]
        [Tooltip("Bu bölgede rastgele üretilecek standart yol parçaları.")]
        public TrackChunk[] ChunkPrefabs;

        [Tooltip("Bölge bitmeden hemen önce üretilecek sınır kapısı / geçiş takı (opsiyonel).")]
        public TrackChunk TransitionGatePrefab;

        [Header("Bölge Müziği (Opsiyonel)")]
        public AudioClip RegionMusic;
    }
}
