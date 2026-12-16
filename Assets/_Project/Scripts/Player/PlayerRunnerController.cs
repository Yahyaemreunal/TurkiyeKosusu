using System;
using System.Collections.Generic;
using UnityEngine;
using TurkiyeKosusu.Core;
using TurkiyeKosusu.Input;
using TurkiyeKosusu.Interactables;

namespace TurkiyeKosusu.Player
{
    /// <summary>
    /// 3 şeritli koşucu kontrolcüsü: şerit değiştirme, zıplama (coyote time & jump buffer),
    /// havada hızlı iniş, eğilme/yuvarlanma, sendeleme ve kültürel güçlendiricileri yönetir.
    /// </summary>
    [RequireComponent(typeof(CharacterController))]
    public class PlayerRunnerController : MonoBehaviour
    {
        [Serializable]
        private struct PowerUpVisualBinding
        {
            public PowerUpType Type;
            public GameObject VisualRoot;
        }

        [Header("Referanslar")]
        [SerializeField] private SwipeInputHandler _inputHandler;
        [SerializeField] private Animator _animator;

        [Header("3 Şerit Hareketi")]
        [SerializeField] private float _laneWidth = 2.5f;
        [SerializeField] private float _laneSwitchSpeed = 14f;

        [Header("Zıplama ve Hızlı İniş")]
        [SerializeField] private float _jumpForce = 13.5f;
        [SerializeField] private float _gravity = -34f;
        [SerializeField] private float _fastFallGravityMultiplier = 3.2f;
        [SerializeField] private float _coyoteTime = 0.10f;
        [SerializeField] private float _jumpBufferTime = 0.12f;

        [Header("Eğilme / Yuvarlanma")]
        [SerializeField] private float _slideDuration = 0.80f;
        [SerializeField] private float _slideHeightMultiplier = 0.5f;

        [Header("Güçlendiriciler ve Koruma")]
        [SerializeField] private int _startingHoverboards = 3;
        [SerializeField] private float _hoverboardDuration = 30f;
        [SerializeField] private float _balloonFlightAltitude = 7.5f;
        [SerializeField] private float _balloonAscendSpeed = 12f;
        [SerializeField] private float _magnetRadius = 10f;
        [SerializeField] private float _postProtectionInvulnerability = 1.2f;
        [SerializeField] private float _stumbleRecoveryDuration = 3.0f;
        [SerializeField] private PowerUpVisualBinding[] _powerUpVisuals;

        public static PlayerRunnerController ActiveInstance { get; private set; }

        public bool IsMagnetActive => IsPowerUpActive(PowerUpType.AltinMiknatis);
        public bool IsFlyingWithBalloon => IsPowerUpActive(PowerUpType.KapadokyaBalonu);
        public float MagnetRadius => _magnetRadius;
        public int AvailableHoverboards { get; private set; }

        /// <summary>Güçlendirici aktifleştiğinde veya süresi güncellendiğinde tetiklenir (Tip, KalanSüre, ToplamSüre).</summary>
        public event Action<PowerUpType, float, float> OnPowerUpUpdated;
        public event Action<PowerUpType> OnProtectionConsumed;
        public event Action OnPlayerStumbled;

        private CharacterController _controller;
        private Lane _currentLane = Lane.Center;
        private Lane _previousLane = Lane.Center;

        private float _verticalVelocity;
        private float _coyoteTimer;
        private float _jumpBufferTimer;
        private float _slideTimer;
        private float _invulnerableTimer;
        private float _stumbleTimer;

        private bool _isSliding;
        private bool _isFastFalling;
        private bool _slideQueuedOnLand;
        private bool _wasGroundedLastFrame;

        private float _defaultControllerHeight;
        private Vector3 _defaultControllerCenter;

        private readonly Dictionary<PowerUpType, float> _activePowerUpTimers = new Dictionary<PowerUpType, float>();
        private readonly Dictionary<PowerUpType, float> _activePowerUpDurations = new Dictionary<PowerUpType, float>();
        private readonly List<PowerUpType> _powerUpKeysBuffer = new List<PowerUpType>();

        private static readonly int AnimIsGrounded = Animator.StringToHash("IsGrounded");
        private static readonly int AnimIsSliding = Animator.StringToHash("IsSliding");
        private static readonly int AnimIsFlying = Animator.StringToHash("IsFlying");
        private static readonly int AnimJumpTrigger = Animator.StringToHash("Jump");

        private void Awake()
        {
            ActiveInstance = this;
            _controller = GetComponent<CharacterController>();
            _defaultControllerHeight = _controller.height;
            _defaultControllerCenter = _controller.center;
            AvailableHoverboards = _startingHoverboards;

            if (_inputHandler == null)
            {
                _inputHandler = FindObjectOfType<SwipeInputHandler>();
            }

            InitializePowerUpVisuals();
        }

        private void OnEnable()
        {
            if (_inputHandler == null)
            {
                return;
            }

            _inputHandler.OnHorizontalSwipe += HandleHorizontalSwipe;
            _inputHandler.OnSwipeUp += HandleSwipeUp;
            _inputHandler.OnSwipeDown += HandleSwipeDown;
            _inputHandler.OnDoubleTap += HandleDoubleTap;
        }

        private void OnDisable()
        {
            if (_inputHandler == null)
            {
                return;
            }

            _inputHandler.OnHorizontalSwipe -= HandleHorizontalSwipe;
            _inputHandler.OnSwipeUp -= HandleSwipeUp;
            _inputHandler.OnSwipeDown -= HandleSwipeDown;
            _inputHandler.OnDoubleTap -= HandleDoubleTap;
        }

        private void OnDestroy()
        {
            if (ActiveInstance == this)
            {
                ActiveInstance = null;
            }
        }

        private void Update()
        {
            if (GameManager.Instance == null || GameManager.Instance.CurrentState != GameState.Playing)
            {
                return;
            }

            float dt = Time.deltaTime;
            TickStatusTimers(dt);
            TickPowerUps(dt);
            UpdateSlideState(dt);
            MoveRunner(dt);
            UpdateAnimator();
        }

        /// <summary>
        /// Belirtilen güçlendiriciyi verilen süre boyunca aktif hale getirir.
        /// </summary>
        public void ActivatePowerUp(PowerUpType type, float duration)
        {
            if (type == PowerUpType.None || duration <= 0f)
            {
                return;
            }

            _activePowerUpTimers[type] = duration;
            _activePowerUpDurations[type] = duration;
            SetPowerUpVisual(type, true);
            OnPowerUpUpdated?.Invoke(type, duration, duration);

            if (type == PowerUpType.KapadokyaBalonu && _isSliding)
            {
                EndSlide();
            }
            else if (type == PowerUpType.CifteCarpan && GameManager.Instance != null)
            {
                GameManager.Instance.SetDoubleMultiplierActive(true);
            }
        }

        /// <summary>
        /// Belirli bir güçlendiricinin şu an aktif olup olmadığını döndürür.
        /// </summary>
        public bool IsPowerUpActive(PowerUpType type)
        {
            return _activePowerUpTimers.TryGetValue(type, out float remaining) && remaining > 0f;
        }

        /// <summary>
        /// Kayan orijin (Floating Origin) sıfırlaması sırasında oyuncuyu Z ekseninde geriye kaydırır.
        /// </summary>
        public void ApplyWorldOriginShift(float zShift)
        {
            _controller.enabled = false;
            transform.position -= new Vector3(0f, 0f, zShift);
            _controller.enabled = true;
        }

        private void HandleHorizontalSwipe(int direction)
        {
            if (GameManager.Instance == null || GameManager.Instance.CurrentState != GameState.Playing)
            {
                return;
            }

            int targetLaneIndex = Mathf.Clamp((int)_currentLane + direction, (int)Lane.Left, (int)Lane.Right);
            Lane nextLane = (Lane)targetLaneIndex;

            if (nextLane == _currentLane)
            {
                // En dış şeritteyken dışarı kaydırılırsa hafif sendeleme uygula
                TriggerStumble();
                return;
            }

            _previousLane = _currentLane;
            _currentLane = nextLane;
        }

        private void HandleSwipeUp()
        {
            if (GameManager.Instance == null || GameManager.Instance.CurrentState != GameState.Playing)
            {
                return;
            }

            _jumpBufferTimer = _jumpBufferTime;
        }

        private void HandleSwipeDown()
        {
            if (GameManager.Instance == null || GameManager.Instance.CurrentState != GameState.Playing)
            {
                return;
            }

            if (IsFlyingWithBalloon)
            {
                return;
            }

            if (_controller.isGrounded)
            {
                if (!_isSliding)
                {
                    StartSlide();
                }
            }
            else
            {
                // Havadayken aşağı kaydırma: hızlı iniş + yere değdiğinde yuvarlanma
                _isFastFalling = true;
                _slideQueuedOnLand = true;
            }
        }

        private void HandleDoubleTap()
        {
            if (GameManager.Instance == null || GameManager.Instance.CurrentState != GameState.Playing)
            {
                return;
            }

            if (AvailableHoverboards <= 0 || IsPowerUpActive(PowerUpType.UcanHali))
            {
                return;
            }

            AvailableHoverboards--;
            ActivatePowerUp(PowerUpType.UcanHali, _hoverboardDuration);
        }

        private void MoveRunner(float dt)
        {
            bool isGrounded = _controller.isGrounded;

            if (isGrounded)
            {
                _coyoteTimer = _coyoteTime;
                _isFastFalling = false;

                if (!_wasGroundedLastFrame && _slideQueuedOnLand)
                {
                    _slideQueuedOnLand = false;
                    StartSlide();
                }
            }
            else
            {
                _coyoteTimer -= dt;
            }

            _wasGroundedLastFrame = isGrounded;

            float deltaY;
            if (IsFlyingWithBalloon)
            {
                float targetY = _balloonFlightAltitude;
                float nextY = Mathf.Lerp(transform.position.y, targetY, 1f - Mathf.Exp(-_balloonAscendSpeed * dt));
                deltaY = nextY - transform.position.y;
                _verticalVelocity = 0f;
            }
            else
            {
                if (isGrounded && _verticalVelocity < 0f)
                {
                    _verticalVelocity = -2f;
                }

                if (_jumpBufferTimer > 0f && _coyoteTimer > 0f)
                {
                    ExecuteJump();
                }

                float gravityFactor = _isFastFalling ? _fastFallGravityMultiplier : 1f;
                _verticalVelocity += _gravity * gravityFactor * dt;
                deltaY = _verticalVelocity * dt;
            }

            // Çerçeve hızından bağımsız yumuşak şerit geçişi
            float targetX = (int)_currentLane * _laneWidth;
            float nextX = Mathf.Lerp(transform.position.x, targetX, 1f - Mathf.Exp(-_laneSwitchSpeed * dt));
            float deltaX = nextX - transform.position.x;

            float forwardSpeed = GameManager.Instance.CurrentSpeed;
            float deltaZ = forwardSpeed * dt;

            _controller.Move(new Vector3(deltaX, deltaY, deltaZ));
            GameManager.Instance.RegisterDistance(deltaZ);
        }

        private void ExecuteJump()
        {
            _jumpBufferTimer = 0f;
            _coyoteTimer = 0f;
            _isFastFalling = false;
            _slideQueuedOnLand = false;

            if (_isSliding)
            {
                EndSlide();
            }

            _verticalVelocity = _jumpForce;
            if (_animator != null)
            {
                _animator.SetTrigger(AnimJumpTrigger);
            }
        }

        private void StartSlide()
        {
            _isSliding = true;
            _slideTimer = _slideDuration;

            float slideHeight = _defaultControllerHeight * _slideHeightMultiplier;
            _controller.height = slideHeight;
            _controller.center = new Vector3(
                _defaultControllerCenter.x,
                _defaultControllerCenter.y - (_defaultControllerHeight - slideHeight) * 0.5f,
                _defaultControllerCenter.z
            );
        }

        private void UpdateSlideState(float dt)
        {
            if (!_isSliding)
            {
                return;
            }

            _slideTimer -= dt;
            if (_slideTimer <= 0f)
            {
                EndSlide();
            }
        }

        private void EndSlide()
        {
            _isSliding = false;
            _slideTimer = 0f;
            _controller.height = _defaultControllerHeight;
            _controller.center = _defaultControllerCenter;
        }

        private void TickStatusTimers(float dt)
        {
            if (_jumpBufferTimer > 0f)
            {
                _jumpBufferTimer -= dt;
            }

            if (_invulnerableTimer > 0f)
            {
                _invulnerableTimer -= dt;
            }

            if (_stumbleTimer > 0f)
            {
                _stumbleTimer -= dt;
            }
        }

        private void TickPowerUps(float dt)
        {
            if (_activePowerUpTimers.Count == 0)
            {
                return;
            }

            _powerUpKeysBuffer.Clear();
            foreach (KeyValuePair<PowerUpType, float> kvp in _activePowerUpTimers)
            {
                _powerUpKeysBuffer.Add(kvp.Key);
            }

            for (int i = 0; i < _powerUpKeysBuffer.Count; i++)
            {
                PowerUpType type = _powerUpKeysBuffer[i];
                float remaining = _activePowerUpTimers[type] - dt;

                if (remaining <= 0f)
                {
                    DeactivatePowerUp(type);
                }
                else
                {
                    _activePowerUpTimers[type] = remaining;
                    OnPowerUpUpdated?.Invoke(type, remaining, _activePowerUpDurations[type]);
                }
            }
        }

        private void DeactivatePowerUp(PowerUpType type)
        {
            _activePowerUpTimers.Remove(type);
            _activePowerUpDurations.Remove(type);
            SetPowerUpVisual(type, false);
            OnPowerUpUpdated?.Invoke(type, 0f, 0f);

            if (type == PowerUpType.KapadokyaBalonu)
            {
                // Balon biterken yere güvenli iniş için kısa süreli koruma sağla
                _invulnerableTimer = Mathf.Max(_invulnerableTimer, _postProtectionInvulnerability);
            }
            else if (type == PowerUpType.CifteCarpan && GameManager.Instance != null)
            {
                GameManager.Instance.SetDoubleMultiplierActive(false);
            }
        }

        private void InitializePowerUpVisuals()
        {
            if (_powerUpVisuals == null)
            {
                return;
            }

            for (int i = 0; i < _powerUpVisuals.Length; i++)
            {
                if (_powerUpVisuals[i].VisualRoot != null)
                {
                    _powerUpVisuals[i].VisualRoot.SetActive(false);
                }
            }
        }

        private void SetPowerUpVisual(PowerUpType type, bool active)
        {
            if (_powerUpVisuals == null)
            {
                return;
            }

            for (int i = 0; i < _powerUpVisuals.Length; i++)
            {
                if (_powerUpVisuals[i].Type == type && _powerUpVisuals[i].VisualRoot != null)
                {
                    _powerUpVisuals[i].VisualRoot.SetActive(active);
                }
            }
        }

        private void OnControllerColliderHit(ControllerColliderHit hit)
        {
            if (GameManager.Instance == null || GameManager.Instance.CurrentState != GameState.Playing)
            {
                return;
            }

            if (_invulnerableTimer > 0f)
            {
                return;
            }

            Obstacle obstacle = hit.collider.GetComponentInParent<Obstacle>();
            if (obstacle == null)
            {
                return;
            }

            // Yandan sürtünme kontrolü: önden çarpmada ölümcül, yan temasta geri sekme/sendeleme
            bool isSideBrush = Mathf.Abs(hit.normal.x) > 0.6f && Mathf.Abs(hit.normal.z) < 0.5f;
            if (isSideBrush && obstacle.CanStumbleOnSide)
            {
                _currentLane = _previousLane;
                TriggerStumble();
                return;
            }

            if (TryConsumeProtection())
            {
                obstacle.DisableAfterShieldImpact();
                return;
            }

            if (obstacle.IsFatalOnHeadOn)
            {
                GameManager.Instance.TriggerGameOver();
            }
        }

        private bool TryConsumeProtection()
        {
            if (IsPowerUpActive(PowerUpType.NazarBoncugu))
            {
                DeactivatePowerUp(PowerUpType.NazarBoncugu);
                _invulnerableTimer = _postProtectionInvulnerability;
                OnProtectionConsumed?.Invoke(PowerUpType.NazarBoncugu);
                return true;
            }

            if (IsPowerUpActive(PowerUpType.UcanHali))
            {
                DeactivatePowerUp(PowerUpType.UcanHali);
                _invulnerableTimer = _postProtectionInvulnerability;
                OnProtectionConsumed?.Invoke(PowerUpType.UcanHali);
                return true;
            }

            return false;
        }

        private void TriggerStumble()
        {
            if (_stumbleTimer > 0f)
            {
                if (!TryConsumeProtection())
                {
                    GameManager.Instance?.TriggerGameOver();
                }
                return;
            }

            _stumbleTimer = _stumbleRecoveryDuration;
            _invulnerableTimer = 0.35f;
            OnPlayerStumbled?.Invoke();
        }

        private void UpdateAnimator()
        {
            if (_animator == null)
            {
                return;
            }

            _animator.SetBool(AnimIsGrounded, _controller.isGrounded);
            _animator.SetBool(AnimIsSliding, _isSliding);
            _animator.SetBool(AnimIsFlying, IsFlyingWithBalloon);
        }
    }
}
