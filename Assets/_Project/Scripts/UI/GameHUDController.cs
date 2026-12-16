using TMPro;
using UnityEngine;
using UnityEngine.UI;
using TurkiyeKosusu.Core;
using TurkiyeKosusu.Player;
using TurkiyeKosusu.World;

namespace TurkiyeKosusu.UI
{
    /// <summary>
    /// Skor, Altın Lira, Çarpan, aktif Bölge başlığı ve güçlendirici durumunu arayüze yansıtır.
    /// </summary>
    public class GameHUDController : MonoBehaviour
    {
        [Header("Üst Bilgi Alanı")]
        [SerializeField] private TMP_Text _scoreText;
        [SerializeField] private TMP_Text _coinsText;
        [SerializeField] private TMP_Text _multiplierText;

        [Header("Bölge Geçiş Bildirimi")]
        [SerializeField] private TMP_Text _regionTitleText;
        [SerializeField] private TMP_Text _regionSubtitleText;
        [SerializeField] private CanvasGroup _regionBannerGroup;
        [SerializeField] private float _bannerDisplaySeconds = 3.0f;

        [Header("Güçlendirici Göstergesi")]
        [SerializeField] private TMP_Text _powerUpStatusText;
        [SerializeField] private Slider _powerUpTimerSlider;

        [Header("Paneller")]
        [SerializeField] private GameObject _readyPanel;
        [SerializeField] private GameObject _pausePanel;
        [SerializeField] private GameObject _gameOverPanel;
        [SerializeField] private TMP_Text _finalScoreText;

        [Header("Sahne Referansları")]
        [SerializeField] private WorldChunkSpawner _worldSpawner;
        [SerializeField] private PlayerRunnerController _playerController;

        private float _bannerTimer;

        private void Awake()
        {
            if (_worldSpawner == null)
            {
                _worldSpawner = FindObjectOfType<WorldChunkSpawner>();
            }

            if (_playerController == null)
            {
                _playerController = FindObjectOfType<PlayerRunnerController>();
            }
        }

        private void OnEnable()
        {
            if (GameManager.Instance != null)
            {
                GameManager.Instance.OnScoreChanged += UpdateScore;
                GameManager.Instance.OnCoinsChanged += UpdateCoins;
                GameManager.Instance.OnMultiplierChanged += UpdateMultiplier;
                GameManager.Instance.OnGameStateChanged += UpdatePanels;
            }

            if (_worldSpawner != null)
            {
                _worldSpawner.OnRegionChanged += ShowRegionBanner;
            }

            if (_playerController != null)
            {
                _playerController.OnPowerUpUpdated += UpdatePowerUpIndicator;
            }
        }

        private void OnDisable()
        {
            if (GameManager.Instance != null)
            {
                GameManager.Instance.OnScoreChanged -= UpdateScore;
                GameManager.Instance.OnCoinsChanged -= UpdateCoins;
                GameManager.Instance.OnMultiplierChanged -= UpdateMultiplier;
                GameManager.Instance.OnGameStateChanged -= UpdatePanels;
            }

            if (_worldSpawner != null)
            {
                _worldSpawner.OnRegionChanged -= ShowRegionBanner;
            }

            if (_playerController != null)
            {
                _playerController.OnPowerUpUpdated -= UpdatePowerUpIndicator;
            }
        }

        private void Start()
        {
            if (GameManager.Instance != null)
            {
                UpdateScore(GameManager.Instance.Score);
                UpdateCoins(GameManager.Instance.CoinsCollected);
                UpdateMultiplier(GameManager.Instance.ActiveMultiplier);
                UpdatePanels(GameManager.Instance.CurrentState);
            }

            HidePowerUpIndicator();
        }

        private void Update()
        {
            if (_regionBannerGroup == null || _bannerTimer <= 0f)
            {
                return;
            }

            _bannerTimer -= Time.deltaTime;
            _regionBannerGroup.alpha = Mathf.Clamp01(_bannerTimer);
        }

        public void OnStartButtonClicked() => GameManager.Instance?.StartRun();
        public void OnPauseButtonClicked() => GameManager.Instance?.TogglePause();
        public void OnRestartButtonClicked() => GameManager.Instance?.RestartRun();

        private void UpdateScore(int score)
        {
            if (_scoreText != null)
            {
                _scoreText.text = score.ToString("N0");
            }
        }

        private void UpdateCoins(int coins)
        {
            if (_coinsText != null)
            {
                _coinsText.text = coins.ToString("N0");
            }
        }

        private void UpdateMultiplier(int multiplier)
        {
            if (_multiplierText != null)
            {
                _multiplierText.text = $"{multiplier}X";
            }
        }

        private void ShowRegionBanner(RegionData region)
        {
            if (region == null)
            {
                return;
            }

            if (_regionTitleText != null)
            {
                _regionTitleText.text = region.DisplayName;
            }

            if (_regionSubtitleText != null)
            {
                _regionSubtitleText.text = region.Subtitle;
            }

            if (_regionBannerGroup != null)
            {
                _regionBannerGroup.alpha = 1f;
                _bannerTimer = _bannerDisplaySeconds;
            }
        }

        private void UpdatePowerUpIndicator(PowerUpType type, float remaining, float total)
        {
            if (remaining <= 0f || total <= 0f)
            {
                HidePowerUpIndicator();
                return;
            }

            if (_powerUpStatusText != null)
            {
                _powerUpStatusText.gameObject.SetActive(true);
                _powerUpStatusText.text = GetPowerUpDisplayName(type);
            }

            if (_powerUpTimerSlider != null)
            {
                _powerUpTimerSlider.gameObject.SetActive(true);
                _powerUpTimerSlider.value = Mathf.Clamp01(remaining / total);
            }
        }

        private void HidePowerUpIndicator()
        {
            if (_powerUpStatusText != null)
            {
                _powerUpStatusText.gameObject.SetActive(false);
            }

            if (_powerUpTimerSlider != null)
            {
                _powerUpTimerSlider.gameObject.SetActive(false);
            }
        }

        private void UpdatePanels(GameState state)
        {
            if (_readyPanel != null) _readyPanel.SetActive(state == GameState.Ready);
            if (_pausePanel != null) _pausePanel.SetActive(state == GameState.Paused);
            if (_gameOverPanel != null) _gameOverPanel.SetActive(state == GameState.GameOver);

            if (state == GameState.GameOver && _finalScoreText != null && GameManager.Instance != null)
            {
                _finalScoreText.text = $"SKOR: {GameManager.Instance.Score:N0}";
            }
        }

        private static string GetPowerUpDisplayName(PowerUpType type)
        {
            switch (type)
            {
                case PowerUpType.KapadokyaBalonu: return "Kapadokya Balonu";
                case PowerUpType.UcanHali: return "Uçan Halı";
                case PowerUpType.NazarBoncugu: return "Nazar Boncuğu";
                case PowerUpType.AltinMiknatis: return "Altın Mıknatıs";
                case PowerUpType.CifteCarpan: return "2x Çarpan";
                default: return string.Empty;
            }
        }
    }
}
