using UnityEngine;
using TurkiyeKosusu.Interactables;

namespace TurkiyeKosusu.World
{
    /// <summary>
    /// Sonsuz yolda ardışık bağlanan tek bir yol bloğunu (ör. 30m) temsil eder.
    /// Havuzdan her çıktığında altındaki engelleri ve toplanabilir öğeleri sıfırlar.
    /// </summary>
    public class TrackChunk : MonoBehaviour, IPoolable
    {
        [Header("Yol Parçası Özellikleri")]
        [SerializeField] private float _chunkLength = 30f;

        public float ChunkLength => _chunkLength;
        public TrackChunk SourcePrefab { get; set; }

        private Collectible[] _collectibles;
        private Obstacle[] _obstacles;

        private void Awake()
        {
            _collectibles = GetComponentsInChildren<Collectible>(true);
            _obstacles = GetComponentsInChildren<Obstacle>(true);
        }

        public void OnSpawnFromPool()
        {
            if (_collectibles != null)
            {
                for (int i = 0; i < _collectibles.Length; i++)
                {
                    _collectibles[i].ResetCollectible();
                }
            }

            if (_obstacles != null)
            {
                for (int i = 0; i < _obstacles.Length; i++)
                {
                    _obstacles[i].ResetObstacle();
                }
            }
        }

        public void OnReturnToPool()
        {
            // Gelecekte parça içi özel partikül veya hareketli araç sıfırlaması burada yapılabilir.
        }
    }
}
