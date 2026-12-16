using UnityEngine;
using TurkiyeKosusu.Core;
using TurkiyeKosusu.Player;

namespace TurkiyeKosusu.Interactables
{
    /// <summary>
    /// Altın Lira ve kültürel güçlendiricilerin (Balon, Uçan Halı, Nazar Boncuğu vb.)
    /// toplanma, dönme ve mıknatısla çekilme davranışlarını yönetir.
    /// </summary>
    [RequireComponent(typeof(Collider))]
    public class Collectible : MonoBehaviour
    {
        [Header("Öğe Türü")]
        [SerializeField] private bool _isCoin = true;
        [SerializeField] private int _coinValue = 1;
        [SerializeField] private PowerUpType _powerUpType = PowerUpType.None;
        [SerializeField] private float _powerUpDuration = 10f;

        [Header("Görsel ve Mıknatıs Ayarları")]
        [SerializeField] private float _rotationSpeed = 120f;
        [SerializeField] private float _magnetPullSpeed = 24f;

        private Vector3 _initialLocalPosition;
        private bool _hasCachedLocalPos;

        private void Awake()
        {
            CacheInitialTransform();
            Collider col = GetComponent<Collider>();
            if (col != null)
            {
                col.isTrigger = true;
            }
        }

        private void Update()
        {
            transform.Rotate(Vector3.up, _rotationSpeed * Time.deltaTime, Space.World);

            if (!_isCoin)
            {
                return;
            }

            PlayerRunnerController runner = PlayerRunnerController.ActiveInstance;
            if (runner == null || !runner.IsMagnetActive)
            {
                return;
            }

            Vector3 targetPos = runner.transform.position + Vector3.up;
            float distanceSq = (targetPos - transform.position).sqrMagnitude;
            float radius = runner.MagnetRadius;

            if (distanceSq <= radius * radius)
            {
                transform.position = Vector3.MoveTowards(transform.position, targetPos, _magnetPullSpeed * Time.deltaTime);
            }
        }

        private void OnTriggerEnter(Collider other)
        {
            PlayerRunnerController runner = other.GetComponentInParent<PlayerRunnerController>();
            if (runner == null)
            {
                return;
            }

            if (_isCoin)
            {
                GameManager.Instance?.AddCoins(_coinValue);
            }
            else if (_powerUpType != PowerUpType.None)
            {
                runner.ActivatePowerUp(_powerUpType, _powerUpDuration);
            }

            gameObject.SetActive(false);
        }

        /// <summary>
        /// Yol parçası havuzdan yeniden kullanıldığında öğeyi orijinal yerel konumuna ve aktif haline döndürür.
        /// </summary>
        public void ResetCollectible()
        {
            CacheInitialTransform();
            transform.localPosition = _initialLocalPosition;
            gameObject.SetActive(true);
        }

        private void CacheInitialTransform()
        {
            if (_hasCachedLocalPos)
            {
                return;
            }

            _initialLocalPosition = transform.localPosition;
            _hasCachedLocalPos = true;
        }
    }
}
