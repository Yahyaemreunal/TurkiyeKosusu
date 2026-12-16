using System;
using UnityEngine;
using UnityEngine.SceneManagement;

namespace TurkiyeKosusu.Core
{
    /// <summary>
    /// Oyun döngüsünü, skor hesaplamasını, Altın Lira sayacını ve artan koşu hızını yönetir.
    /// </summary>
    public class GameManager : MonoBehaviour
    {
        public static GameManager Instance { get; private set; }

        [Header("Hız Ayarları")]
        [SerializeField] private float _baseSpeed = 12f;
        [SerializeField] private float _maxSpeed = 28f;
        [SerializeField] private float _speedIncreasePerSecond = 0.12f;

        [Header("Skor Ayarları")]
        [SerializeField] private float _scorePerMeter = 10f;
        [SerializeField] private int _baseMultiplier = 1;

        public GameState CurrentState { get; private set; } = GameState.Ready;
        public float CurrentSpeed { get; private set; }
        public float DistanceTraveled { get; private set; }
        public int Score { get; private set; }
        public int CoinsCollected { get; private set; }
        public int ActiveMultiplier => _hasDoubleMultiplier ? _baseMultiplier * 2 : _baseMultiplier;

        public event Action<GameState> OnGameStateChanged;
        public event Action<int> OnScoreChanged;
        public event Action<int> OnCoinsChanged;
        public event Action<int> OnMultiplierChanged;

        private bool _hasDoubleMultiplier;
        private float _scoreAccumulator;

        private void Awake()
        {
            if (Instance != null && Instance != this)
            {
                Destroy(gameObject);
                return;
            }

            Instance = this;
            InitializeRunValues();
        }

        private void Update()
        {
            if (CurrentState != GameState.Playing)
            {
                return;
            }

            // Zamanla koşu hızını üst sınıra kadar akıcı biçimde artır
            if (CurrentSpeed < _maxSpeed)
            {
                CurrentSpeed = Mathf.Min(_maxSpeed, CurrentSpeed + _speedIncreasePerSecond * Time.deltaTime);
            }
        }

        /// <summary>
        /// Koşuyu başlatır ve zamanı normale döndürür.
        /// </summary>
        public void StartRun()
        {
            if (CurrentState == GameState.Playing)
            {
                return;
            }

            InitializeRunValues();
            SetGameState(GameState.Playing);
        }

        /// <summary>
        /// Oyunu duraklatır veya devam ettirir.
        /// </summary>
        public void TogglePause()
        {
            if (CurrentState == GameState.Playing)
            {
                Time.timeScale = 0f;
                SetGameState(GameState.Paused);
            }
            else if (CurrentState == GameState.Paused)
            {
                Time.timeScale = 1f;
                SetGameState(GameState.Playing);
            }
        }

        /// <summary>
        /// Koşucunun kurtarılamayan bir engele çarpması sonucu oyunu sonlandırır.
        /// </summary>
        public void TriggerGameOver()
        {
            if (CurrentState == GameState.GameOver)
            {
                return;
            }

            Time.timeScale = 1f;
            SetGameState(GameState.GameOver);
        }

        /// <summary>
        /// Aktif sahneyi yeniden yükleyerek yeni koşu başlatır.
        /// </summary>
        public void RestartRun()
        {
            Time.timeScale = 1f;
            SceneManager.LoadScene(SceneManager.GetActiveScene().buildIndex);
        }

        /// <summary>
        /// Oyuncunun ilerlediği mesafeyi kaydeder ve çarpanı uygulayarak skoru günceller.
        /// </summary>
        public void RegisterDistance(float deltaMeters)
        {
            if (CurrentState != GameState.Playing || deltaMeters <= 0f)
            {
                return;
            }

            DistanceTraveled += deltaMeters;
            _scoreAccumulator += deltaMeters * _scorePerMeter * ActiveMultiplier;

            int newScore = Mathf.FloorToInt(_scoreAccumulator);
            if (newScore != Score)
            {
                Score = newScore;
                OnScoreChanged?.Invoke(Score);
            }
        }

        /// <summary>
        /// Toplanan Altın Lira miktarını artırır.
        /// </summary>
        public void AddCoins(int amount)
        {
            if (amount <= 0)
            {
                return;
            }

            CoinsCollected += amount;
            OnCoinsChanged?.Invoke(CoinsCollected);
        }

        /// <summary>
        /// Çifte Çarpan (2x) güçlendiricisinin durumunu günceller.
        /// </summary>
        public void SetDoubleMultiplierActive(bool active)
        {
            if (_hasDoubleMultiplier == active)
            {
                return;
            }

            _hasDoubleMultiplier = active;
            OnMultiplierChanged?.Invoke(ActiveMultiplier);
        }

        private void InitializeRunValues()
        {
            Time.timeScale = 1f;
            CurrentSpeed = _baseSpeed;
            DistanceTraveled = 0f;
            Score = 0;
            CoinsCollected = 0;
            _scoreAccumulator = 0f;
            _hasDoubleMultiplier = false;

            OnScoreChanged?.Invoke(Score);
            OnCoinsChanged?.Invoke(CoinsCollected);
            OnMultiplierChanged?.Invoke(ActiveMultiplier);
        }

        private void SetGameState(GameState nextState)
        {
            CurrentState = nextState;
            OnGameStateChanged?.Invoke(CurrentState);
        }
    }
}
