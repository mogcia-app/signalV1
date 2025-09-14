/**
 * アクセシビリティユーティリティ
 * キーボードナビゲーション、スクリーンリーダー対応、ARIA属性管理
 */

export interface AccessibilityConfig {
  enableKeyboardNavigation: boolean
  enableScreenReader: boolean
  enableHighContrast: boolean
  enableReducedMotion: boolean
  enableFocusVisible: boolean
  announceChanges: boolean
}

export const DEFAULT_ACCESSIBILITY_CONFIG: AccessibilityConfig = {
  enableKeyboardNavigation: true,
  enableScreenReader: true,
  enableHighContrast: false,
  enableReducedMotion: false,
  enableFocusVisible: true,
  announceChanges: true
}

/**
 * キーボードナビゲーション用のキーコード
 */
export const KEYBOARD_KEYS = {
  TAB: 'Tab',
  ENTER: 'Enter',
  SPACE: ' ',
  ESCAPE: 'Escape',
  ARROW_UP: 'ArrowUp',
  ARROW_DOWN: 'ArrowDown',
  ARROW_LEFT: 'ArrowLeft',
  ARROW_RIGHT: 'ArrowRight',
  HOME: 'Home',
  END: 'End',
  PAGE_UP: 'PageUp',
  PAGE_DOWN: 'PageDown'
} as const

/**
 * ARIA属性の管理
 */
export class ARIAManager {
  private static instance: ARIAManager
  private liveRegion: HTMLElement | null = null
  private focusTrap: HTMLElement | null = null

  static getInstance(): ARIAManager {
    if (!ARIAManager.instance) {
      ARIAManager.instance = new ARIAManager()
    }
    return ARIAManager.instance
  }

  /**
   * ライブリージョンの初期化
   */
  initializeLiveRegion(): void {
    if (typeof window === 'undefined') return

    this.liveRegion = document.createElement('div')
    this.liveRegion.setAttribute('aria-live', 'polite')
    this.liveRegion.setAttribute('aria-atomic', 'true')
    this.liveRegion.className = 'sr-only'
    document.body.appendChild(this.liveRegion)
  }

  /**
   * ライブリージョンにメッセージを送信
   */
  announce(message: string, priority: 'polite' | 'assertive' = 'polite'): void {
    if (!this.liveRegion) {
      this.initializeLiveRegion()
    }

    if (this.liveRegion) {
      this.liveRegion.setAttribute('aria-live', priority)
      this.liveRegion.textContent = message
    }
  }

  /**
   * フォーカストラップの設定
   */
  setFocusTrap(element: HTMLElement): void {
    this.focusTrap = element
    this.setupFocusTrap()
  }

  /**
   * フォーカストラップの実装
   */
  private setupFocusTrap(): void {
    if (!this.focusTrap) return

    const focusableElements = this.getFocusableElements(this.focusTrap)
    if (focusableElements.length === 0) return

    const firstElement = focusableElements[0]
    const lastElement = focusableElements[focusableElements.length - 1]

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === KEYBOARD_KEYS.TAB) {
        if (e.shiftKey) {
          if (document.activeElement === firstElement) {
            e.preventDefault()
            lastElement.focus()
          }
        } else {
          if (document.activeElement === lastElement) {
            e.preventDefault()
            firstElement.focus()
          }
        }
      }
    }

    this.focusTrap.addEventListener('keydown', handleKeyDown)
  }

  /**
   * フォーカス可能な要素を取得
   */
  private getFocusableElements(container: HTMLElement): HTMLElement[] {
    const focusableSelectors = [
      'button:not([disabled])',
      'input:not([disabled])',
      'select:not([disabled])',
      'textarea:not([disabled])',
      'a[href]',
      '[tabindex]:not([tabindex="-1"])',
      '[contenteditable="true"]'
    ]

    return Array.from(container.querySelectorAll(focusableSelectors.join(', '))) as HTMLElement[]
  }

  /**
   * フォーカストラップを解除
   */
  removeFocusTrap(): void {
    if (this.focusTrap) {
      this.focusTrap.removeEventListener('keydown', this.setupFocusTrap)
      this.focusTrap = null
    }
  }
}

/**
 * キーボードナビゲーションの管理
 */
export class KeyboardNavigationManager {
  private static instance: KeyboardNavigationManager
  private currentIndex = 0
  private elements: HTMLElement[] = []
  private container: HTMLElement | null = null

  static getInstance(): KeyboardNavigationManager {
    if (!KeyboardNavigationManager.instance) {
      KeyboardNavigationManager.instance = new KeyboardNavigationManager()
    }
    return KeyboardNavigationManager.instance
  }

  /**
   * ナビゲーション可能な要素を設定
   */
  setNavigableElements(container: HTMLElement, selector: string = '[tabindex]:not([tabindex="-1"])'): void {
    this.container = container
    this.elements = Array.from(container.querySelectorAll(selector)) as HTMLElement[]
    this.currentIndex = 0
  }

  /**
   * キーボードイベントの処理
   */
  handleKeyDown(e: KeyboardEvent): void {
    if (!this.container || this.elements.length === 0) return

    switch (e.key) {
      case KEYBOARD_KEYS.ARROW_DOWN:
      case KEYBOARD_KEYS.ARROW_RIGHT:
        e.preventDefault()
        this.navigateNext()
        break
      case KEYBOARD_KEYS.ARROW_UP:
      case KEYBOARD_KEYS.ARROW_LEFT:
        e.preventDefault()
        this.navigatePrevious()
        break
      case KEYBOARD_KEYS.HOME:
        e.preventDefault()
        this.navigateToFirst()
        break
      case KEYBOARD_KEYS.END:
        e.preventDefault()
        this.navigateToLast()
        break
    }
  }

  /**
   * 次の要素に移動
   */
  private navigateNext(): void {
    this.currentIndex = (this.currentIndex + 1) % this.elements.length
    this.focusCurrentElement()
  }

  /**
   * 前の要素に移動
   */
  private navigatePrevious(): void {
    this.currentIndex = this.currentIndex === 0 ? this.elements.length - 1 : this.currentIndex - 1
    this.focusCurrentElement()
  }

  /**
   * 最初の要素に移動
   */
  private navigateToFirst(): void {
    this.currentIndex = 0
    this.focusCurrentElement()
  }

  /**
   * 最後の要素に移動
   */
  private navigateToLast(): void {
    this.currentIndex = this.elements.length - 1
    this.focusCurrentElement()
  }

  /**
   * 現在の要素にフォーカス
   */
  private focusCurrentElement(): void {
    if (this.elements[this.currentIndex]) {
      this.elements[this.currentIndex].focus()
    }
  }

  /**
   * ナビゲーションをリセット
   */
  reset(): void {
    this.elements = []
    this.currentIndex = 0
    this.container = null
  }
}

/**
 * スクリーンリーダー対応の管理
 */
export class ScreenReaderManager {
  private static instance: ScreenReaderManager
  private announcements: string[] = []

  static getInstance(): ScreenReaderManager {
    if (!ScreenReaderManager.instance) {
      ScreenReaderManager.instance = new ScreenReaderManager()
    }
    return ScreenReaderManager.instance
  }

  /**
   * アナウンスメントを追加
   */
  announce(message: string, priority: 'polite' | 'assertive' = 'polite'): void {
    const ariaManager = ARIAManager.getInstance()
    ariaManager.announce(message, priority)
    this.announcements.push(message)
  }

  /**
   * フォームの状態をアナウンス
   */
  announceFormState(form: HTMLFormElement): void {
    const requiredFields = form.querySelectorAll('[required]')
    const filledFields = form.querySelectorAll('[required]:valid')
    
    this.announce(
      `フォーム: ${filledFields.length}/${requiredFields.length}の必須項目が入力されています`,
      'polite'
    )
  }

  /**
   * テーブルの状態をアナウンス
   */
  announceTableState(table: HTMLTableElement): void {
    const rows = table.querySelectorAll('tbody tr')
    const selectedRows = table.querySelectorAll('tbody tr[aria-selected="true"]')
    
    this.announce(
      `テーブル: ${selectedRows.length}/${rows.length}行が選択されています`,
      'polite'
    )
  }

  /**
   * ページの状態をアナウンス
   */
  announcePageState(pageTitle: string, sectionCount: number): void {
    this.announce(
      `${pageTitle}ページが読み込まれました。${sectionCount}個のセクションがあります`,
      'polite'
    )
  }
}

/**
 * 高コントラストモードの管理
 */
export class HighContrastManager {
  private static instance: HighContrastManager
  private isEnabled = false

  static getInstance(): HighContrastManager {
    if (!HighContrastManager.instance) {
      HighContrastManager.instance = new HighContrastManager()
    }
    return HighContrastManager.instance
  }

  /**
   * 高コントラストモードを有効化
   */
  enable(): void {
    this.isEnabled = true
    document.documentElement.classList.add('high-contrast')
    this.applyHighContrastStyles()
  }

  /**
   * 高コントラストモードを無効化
   */
  disable(): void {
    this.isEnabled = false
    document.documentElement.classList.remove('high-contrast')
    this.removeHighContrastStyles()
  }

  /**
   * 高コントラストスタイルを適用
   */
  private applyHighContrastStyles(): void {
    const style = document.createElement('style')
    style.id = 'high-contrast-styles'
    style.textContent = `
      .high-contrast {
        --bg-color: #000000;
        --text-color: #ffffff;
        --border-color: #ffffff;
        --focus-color: #ffff00;
      }
      
      .high-contrast * {
        background-color: var(--bg-color) !important;
        color: var(--text-color) !important;
        border-color: var(--border-color) !important;
      }
      
      .high-contrast *:focus {
        outline: 2px solid var(--focus-color) !important;
        outline-offset: 2px !important;
      }
    `
    document.head.appendChild(style)
  }

  /**
   * 高コントラストスタイルを削除
   */
  private removeHighContrastStyles(): void {
    const style = document.getElementById('high-contrast-styles')
    if (style) {
      style.remove()
    }
  }

  /**
   * 高コントラストモードの状態を取得
   */
  isHighContrastEnabled(): boolean {
    return this.isEnabled
  }
}

/**
 * アクセシビリティ設定の管理
 */
export class AccessibilitySettingsManager {
  private static instance: AccessibilitySettingsManager
  private config: AccessibilityConfig = DEFAULT_ACCESSIBILITY_CONFIG

  static getInstance(): AccessibilitySettingsManager {
    if (!AccessibilitySettingsManager.instance) {
      AccessibilitySettingsManager.instance = new AccessibilitySettingsManager()
    }
    return AccessibilitySettingsManager.instance
  }

  /**
   * 設定を更新
   */
  updateConfig(newConfig: Partial<AccessibilityConfig>): void {
    this.config = { ...this.config, ...newConfig }
    this.applySettings()
  }

  /**
   * 設定を適用
   */
  private applySettings(): void {
    if (this.config.enableHighContrast) {
      HighContrastManager.getInstance().enable()
    } else {
      HighContrastManager.getInstance().disable()
    }

    if (this.config.enableReducedMotion) {
      document.documentElement.classList.add('reduced-motion')
    } else {
      document.documentElement.classList.remove('reduced-motion')
    }

    if (this.config.enableFocusVisible) {
      document.documentElement.classList.add('focus-visible')
    } else {
      document.documentElement.classList.remove('focus-visible')
    }
  }

  /**
   * 設定を取得
   */
  getConfig(): AccessibilityConfig {
    return { ...this.config }
  }

  /**
   * 設定をリセット
   */
  resetConfig(): void {
    this.config = { ...DEFAULT_ACCESSIBILITY_CONFIG }
    this.applySettings()
  }
}

/**
 * アクセシビリティヘルパー関数
 */
export const accessibilityHelpers = {
  /**
   * フォーカス可能な要素かチェック
   */
  isFocusable(element: HTMLElement): boolean {
    const focusableSelectors = [
      'button:not([disabled])',
      'input:not([disabled])',
      'select:not([disabled])',
      'textarea:not([disabled])',
      'a[href]',
      '[tabindex]:not([tabindex="-1"])',
      '[contenteditable="true"]'
    ]
    
    return focusableSelectors.some(selector => element.matches(selector))
  },

  /**
   * ARIA属性を設定
   */
  setARIA(element: HTMLElement, attributes: Record<string, string>): void {
    Object.entries(attributes).forEach(([key, value]) => {
      element.setAttribute(key, value)
    })
  },

  /**
   * フォーカスを設定
   */
  setFocus(element: HTMLElement): void {
    element.focus()
    element.scrollIntoView({ behavior: 'smooth', block: 'center' })
  },

  /**
   * フォーカスをトラップ
   */
  trapFocus(container: HTMLElement): void {
    ARIAManager.getInstance().setFocusTrap(container)
  },

  /**
   * フォーカストラップを解除
   */
  releaseFocus(): void {
    ARIAManager.getInstance().removeFocusTrap()
  },

  /**
   * アナウンスメントを送信
   */
  announce(message: string, priority: 'polite' | 'assertive' = 'polite'): void {
    ScreenReaderManager.getInstance().announce(message, priority)
  }
}
