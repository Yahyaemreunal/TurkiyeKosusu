using UnityEngine;
using TurkiyeKosusu.Core;

namespace TurkiyeKosusu.Interactables
{
    /// <summary>
    /// Yol üzerindeki engelleri (Nostaljik Tramvay, Sarı Taksi, Simit Arabası, Bariyerler) tanımlar.
    /// </summary>
    public class Obstacle : MonoBehaviour
    {
        [Header("Engel Tanımı")]
        [SerializeField] private ObstacleType _obstacleType = ObstacleType.YolCalismasiAlcak;
        [SerializeField] private ObstaclePassRule _passRule = ObstaclePassRule.JumpOver;

        [Header("Çarpışma Davranışı")]
        [SerializeField] private bool _isFatalOnHeadOn = true;
        [SerializeField] private bool _canStumbleOnSide = true;

        public ObstacleType ObstacleType => _obstacleType;
        public ObstaclePassRule PassRule => _passRule;
        public bool IsFatalOnHeadOn => _isFatalOnHeadOn;
        public bool CanStumbleOnSide => _canStumbleOnSide;

        /// <summary>
        /// Kalkan (Nazar Boncuğu) veya Uçan Halı engeli emdiğinde engeli geçici olarak devre dışı bırakır.
        /// </summary>
        public void DisableAfterShieldImpact()
        {
            gameObject.SetActive(false);
        }

        /// <summary>
        /// Yol parçası ObjectPool'dan tekrar alındığında engeli ilk durumuna döndürür.
        /// </summary>
        public void ResetObstacle()
        {
            gameObject.SetActive(true);
        }
    }
}
