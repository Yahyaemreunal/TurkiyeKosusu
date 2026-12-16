using System;
using System.Collections.Generic;
using UnityEngine;
using TurkiyeKosusu.Core;
using TurkiyeKosusu.Player;

namespace TurkiyeKosusu.World
{
    /// <summary>
    /// Object Pooling kullanarak sonsuz yolu üretir ve mesafeye bağlı olarak
    /// Türkiye'nin 7 bölgesi arasında kesintisiz atmosfer/yol geçişlerini yönetir.
    /// </summary>
    public class WorldChunkSpawner : MonoBehaviour
    {
        [Header("Referanslar")]
        [SerializeField] private Transform _playerTransform;
        [SerializeField] private PlayerRunnerController _playerController;
        [SerializeField] private Transform _poolContainer;
        [SerializeField] private UnityEngine.Camera _mainCamera;
        [SerializeField] private Light _directionalLight;

        [Header("Bölge Sıralaması (7 Bölge)")]
        [SerializeField] private RegionData[] _regions;

        [Header("Havuz ve Üretim Ayarları")]
        [SerializeField] private int _poolSizePerPrefab = 3;
        [SerializeField] private int _initialChunksAhead = 6;
        [SerializeField] private float _spawnAheadDistance = 150f;
        [SerializeField] private float _despawnBehindDistance = 25f;
        [SerializeField] private float _atmosphereTransitionSpeed = 2.0f;
        [SerializeField] private float _floatingOriginThreshold = 5000f;

        public RegionData CurrentRegion => _regions != null && _regions.Length > 0 ? _regions[_currentRegionIndex] : null;
        public event Action<RegionData> OnRegionChanged;

        private readonly Dictionary<TrackChunk, ObjectPool<TrackChunk>> _poolsByPrefab = new Dictionary<TrackChunk, ObjectPool<TrackChunk>>();
        private readonly Queue<TrackChunk> _activeChunks = new Queue<TrackChunk>();

        private int _currentRegionIndex;
        private float _distanceInCurrentRegion;
        private float _nextSpawnZ;
        private float _lastPlayerZ;
        private bool _transitionGateSpawnedForCurrentRegion;

        private void Start()
        {
            ResolveReferences();
            if (_regions == null || _regions.Length == 0 || _playerTransform == null)
            {
                Debug.LogWarning("[WorldChunkSpawner] Bölge verileri veya oyuncu referansı atanmamış.");
                return;
            }

            WarmUpPools();
            InitializeAtmosphere(CurrentRegion);
            OnRegionChanged?.Invoke(CurrentRegion);

            _lastPlayerZ = _playerTransform.position.z;
            _nextSpawnZ = 0f;

            for (int i = 0; i < _initialChunksAhead; i++)
            {
                SpawnNextChunk();
            }
        }

        private void Update()
        {
            if (_regions == null || _regions.Length == 0 || _playerTransform == null)
            {
                return;
            }

            float playerZ = _playerTransform.position.z;
            float deltaZ = Mathf.Max(0f, playerZ - _lastPlayerZ);
            _lastPlayerZ = playerZ;

            UpdateRegionProgress(deltaZ);
            BlendAtmosphere(Time.deltaTime);

            while (_nextSpawnZ < playerZ + _spawnAheadDistance)
            {
                SpawnNextChunk();
            }

            DespawnPassedChunks(playerZ);
            CheckFloatingOrigin(playerZ);
        }

        private void ResolveReferences()
        {
            if (_playerController == null)
            {
                _playerController = FindObjectOfType<PlayerRunnerController>();
            }

            if (_playerTransform == null && _playerController != null)
            {
                _playerTransform = _playerController.transform;
            }

            if (_mainCamera == null)
            {
                _mainCamera = UnityEngine.Camera.main;
            }

            if (_poolContainer == null)
            {
                _poolContainer = transform;
            }
        }

        private void WarmUpPools()
        {
            for (int r = 0; r < _regions.Length; r++)
            {
                RegionData region = _regions[r];
                if (region == null)
                {
                    continue;
                }

                RegisterPrefabPool(region.TransitionGatePrefab);

                if (region.ChunkPrefabs == null)
                {
                    continue;
                }

                for (int c = 0; c < region.ChunkPrefabs.Length; c++)
                {
                    RegisterPrefabPool(region.ChunkPrefabs[c]);
                }
            }
        }

        private void RegisterPrefabPool(TrackChunk prefab)
        {
            if (prefab == null || _poolsByPrefab.ContainsKey(prefab))
            {
                return;
            }

            _poolsByPrefab[prefab] = new ObjectPool<TrackChunk>(prefab, _poolSizePerPrefab, _poolContainer);
        }

        private void SpawnNextChunk()
        {
            RegionData region = CurrentRegion;
            if (region == null)
            {
                return;
            }

            TrackChunk selectedPrefab = SelectChunkPrefabForRegion(region);
            if (selectedPrefab == null)
            {
                _nextSpawnZ += 30f;
                return;
            }

            TrackChunk chunk = _poolsByPrefab[selectedPrefab].Get();
            chunk.SourcePrefab = selectedPrefab;
            chunk.transform.position = new Vector3(0f, 0f, _nextSpawnZ);
            chunk.transform.rotation = Quaternion.identity;

            _activeChunks.Enqueue(chunk);
            _nextSpawnZ += chunk.ChunkLength;
        }

        private TrackChunk SelectChunkPrefabForRegion(RegionData region)
        {
            float remainingMeters = region.DurationMeters - _distanceInCurrentRegion;
            if (!_transitionGateSpawnedForCurrentRegion && region.TransitionGatePrefab != null && remainingMeters <= 90f)
            {
                _transitionGateSpawnedForCurrentRegion = true;
                return region.TransitionGatePrefab;
            }

            if (region.ChunkPrefabs == null || region.ChunkPrefabs.Length == 0)
            {
                return null;
            }

            int randomIndex = UnityEngine.Random.Range(0, region.ChunkPrefabs.Length);
            return region.ChunkPrefabs[randomIndex];
        }

        private void DespawnPassedChunks(float playerZ)
        {
            while (_activeChunks.Count > 0)
            {
                TrackChunk oldest = _activeChunks.Peek();
                float chunkEndZ = oldest.transform.position.z + oldest.ChunkLength;

                if (chunkEndZ >= playerZ - _despawnBehindDistance)
                {
                    break;
                }

                _activeChunks.Dequeue();
                if (oldest.SourcePrefab != null && _poolsByPrefab.TryGetValue(oldest.SourcePrefab, out ObjectPool<TrackChunk> pool))
                {
                    pool.Return(oldest);
                }
                else
                {
                    oldest.gameObject.SetActive(false);
                }
            }
        }

        private void UpdateRegionProgress(float deltaZ)
        {
            RegionData current = CurrentRegion;
            if (current == null)
            {
                return;
            }

            _distanceInCurrentRegion += deltaZ;
            if (_distanceInCurrentRegion < current.DurationMeters)
            {
                return;
            }

            _distanceInCurrentRegion -= current.DurationMeters;
            _currentRegionIndex = (_currentRegionIndex + 1) % _regions.Length;
            _transitionGateSpawnedForCurrentRegion = false;

            OnRegionChanged?.Invoke(CurrentRegion);
        }

        private void InitializeAtmosphere(RegionData region)
        {
            if (region == null)
            {
                return;
            }

            RenderSettings.fog = true;
            RenderSettings.fogMode = FogMode.ExponentialSquared;
            RenderSettings.fogColor = region.FogColor;
            RenderSettings.fogDensity = region.FogDensity;

            if (_mainCamera != null)
            {
                _mainCamera.backgroundColor = region.SkyBackgroundColor;
            }

            if (_directionalLight != null)
            {
                _directionalLight.color = region.SunLightColor;
            }
        }

        private void BlendAtmosphere(float dt)
        {
            RegionData target = CurrentRegion;
            if (target == null)
            {
                return;
            }

            float t = 1f - Mathf.Exp(-_atmosphereTransitionSpeed * dt);
            RenderSettings.fogColor = Color.Lerp(RenderSettings.fogColor, target.FogColor, t);
            RenderSettings.fogDensity = Mathf.Lerp(RenderSettings.fogDensity, target.FogDensity, t);

            if (_mainCamera != null)
            {
                _mainCamera.backgroundColor = Color.Lerp(_mainCamera.backgroundColor, target.SkyBackgroundColor, t);
            }

            if (_directionalLight != null)
            {
                _directionalLight.color = Color.Lerp(_directionalLight.color, target.SunLightColor, t);
            }
        }

        private void CheckFloatingOrigin(float playerZ)
        {
            if (playerZ < _floatingOriginThreshold)
            {
                return;
            }

            if (_playerController != null)
            {
                _playerController.ApplyWorldOriginShift(playerZ);
            }
            else
            {
                _playerTransform.position -= new Vector3(0f, 0f, playerZ);
            }

            foreach (TrackChunk chunk in _activeChunks)
            {
                chunk.transform.position -= new Vector3(0f, 0f, playerZ);
            }

            _nextSpawnZ -= playerZ;
            _lastPlayerZ -= playerZ;
        }
    }
}
