#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

#[cfg(target_os = "macos")]
use objc2_app_kit::{NSStatusWindowLevel, NSWindow, NSWindowCollectionBehavior};
use std::fs;
use std::sync::atomic::{AtomicBool, Ordering};
#[cfg(target_os = "macos")]
use std::sync::mpsc;
#[cfg(target_os = "macos")]
use std::time::Duration;
use tauri::image::Image;
use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::Manager;
use tauri::WindowEvent;
#[cfg(desktop)]
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};

const TRAY_TOGGLE_ID: &str = "tray_toggle_window";
const TRAY_QUIT_ID: &str = "tray_quit";
static MAIN_WINDOW_VISIBLE_ON_ALL_WORKSPACES: AtomicBool = AtomicBool::new(true);

fn main() {
    let app = tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_notification::init())
        .setup(|app| {
            setup_tray(app)?;
            setup_global_shortcut(app)?;

            Ok(())
        })
        .on_menu_event(|app, event| match event.id().as_ref() {
            TRAY_TOGGLE_ID => toggle_main_window(app),
            TRAY_QUIT_ID => app.exit(0),
            _ => {}
        })
        .on_window_event(|window, event| {
            if window.label() == "main" {
                if let WindowEvent::CloseRequested { api, .. } = event {
                    api.prevent_close();
                    let _ = window.hide();
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            apply_desktop_window_behavior,
            inspect_desktop_window_behavior,
            quit_app,
            read_text_file,
            update_tray_tooltip,
            start_window_drag,
            write_text_file
        ])
        .build(tauri::generate_context!())
        .expect("error while running Time Journey");

    app.run(|app_handle, event| match event {
        tauri::RunEvent::Ready => keep_existing_main_window_floating(app_handle),
        #[cfg(target_os = "macos")]
        tauri::RunEvent::Reopen { .. } => show_main_window(app_handle),
        _ => {}
    });
}

fn keep_existing_main_window_floating<R: tauri::Runtime>(app: &tauri::AppHandle<R>) {
    if let Some(window) = app.get_webview_window("main") {
        if let Err(error) = apply_native_app_policy(
            app,
            MAIN_WINDOW_VISIBLE_ON_ALL_WORKSPACES.load(Ordering::Relaxed),
        ) {
            eprintln!("failed to apply Time Journey app policy: {error}");
        }

        keep_main_window_floating(&window);
    }
}

fn setup_tray(app: &mut tauri::App) -> tauri::Result<()> {
    let toggle = MenuItem::with_id(app, TRAY_TOGGLE_ID, "显示/隐藏浮窗", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, TRAY_QUIT_ID, "退出 Time Journey", true, None::<&str>)?;
    let separator = PredefinedMenuItem::separator(app)?;
    let menu = Menu::with_items(app, &[&toggle, &separator, &quit])?;
    let icon = Image::from_bytes(include_bytes!("../icons/icon.png"))?;

    TrayIconBuilder::with_id("time-journey-tray")
        .icon(icon)
        .icon_as_template(true)
        .title("TJ")
        .tooltip("Time Journey")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_tray_icon_event(|tray, event| {
            if matches!(
                event,
                TrayIconEvent::Click {
                    button: MouseButton::Left,
                    button_state: MouseButtonState::Up,
                    ..
                }
            ) {
                toggle_main_window(tray.app_handle());
            }
        })
        .build(app)?;

    Ok(())
}

#[cfg(desktop)]
fn setup_global_shortcut(app: &mut tauri::App) -> tauri::Result<()> {
    let handler_shortcut = time_journey_shortcut();

    app.handle().plugin(
        tauri_plugin_global_shortcut::Builder::new()
            .with_handler(move |app, shortcut, event| {
                if shortcut == &handler_shortcut && event.state() == ShortcutState::Pressed {
                    toggle_main_window(app);
                }
            })
            .build(),
    )?;

    if let Err(error) = app.global_shortcut().register(time_journey_shortcut()) {
        eprintln!("failed to register Time Journey global shortcut: {error}");
    }

    Ok(())
}

#[cfg(not(desktop))]
fn setup_global_shortcut(_app: &mut tauri::App) -> tauri::Result<()> {
    Ok(())
}

#[cfg(desktop)]
fn time_journey_shortcut() -> Shortcut {
    Shortcut::new(Some(Modifiers::SUPER | Modifiers::SHIFT), Code::Space)
}

fn toggle_main_window<R: tauri::Runtime>(app: &tauri::AppHandle<R>) {
    if let Some(window) = app.get_webview_window("main") {
        let is_visible = window.is_visible().unwrap_or(true);
        let is_minimized = window.is_minimized().unwrap_or(false);

        if is_visible && !is_minimized {
            let _ = window.hide();
        } else {
            show_main_window(app);
        }
    }
}

fn show_main_window<R: tauri::Runtime>(app: &tauri::AppHandle<R>) {
    if let Some(window) = app.get_webview_window("main") {
        keep_main_window_floating(&window);
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
        keep_main_window_floating(&window);
    }
}

fn keep_main_window_floating<R: tauri::Runtime>(window: &tauri::WebviewWindow<R>) {
    let visible_on_all_workspaces = MAIN_WINDOW_VISIBLE_ON_ALL_WORKSPACES.load(Ordering::Relaxed);
    let _ = window.set_always_on_top(true);
    let _ = window.set_visible_on_all_workspaces(visible_on_all_workspaces);
    let _ = apply_native_workspace_behavior(window, visible_on_all_workspaces);
}

#[tauri::command]
fn apply_desktop_window_behavior<R: tauri::Runtime>(
    app: tauri::AppHandle<R>,
    window: tauri::WebviewWindow<R>,
    visible_on_all_workspaces: bool,
) -> Result<(), String> {
    MAIN_WINDOW_VISIBLE_ON_ALL_WORKSPACES.store(visible_on_all_workspaces, Ordering::Relaxed);
    apply_native_app_policy(&app, visible_on_all_workspaces)?;
    window
        .set_always_on_top(true)
        .map_err(|error| error.to_string())?;
    window
        .set_visible_on_all_workspaces(visible_on_all_workspaces)
        .map_err(|error| error.to_string())?;
    apply_native_workspace_behavior(&window, visible_on_all_workspaces)
}

#[tauri::command]
fn inspect_desktop_window_behavior<R: tauri::Runtime>(
    window: tauri::WebviewWindow<R>,
) -> Result<String, String> {
    inspect_native_workspace_behavior(&window)
}

#[tauri::command]
fn quit_app<R: tauri::Runtime>(app: tauri::AppHandle<R>) {
    app.exit(0);
}

#[cfg(target_os = "macos")]
fn apply_native_app_policy<R: tauri::Runtime>(
    app: &tauri::AppHandle<R>,
    visible_on_all_workspaces: bool,
) -> Result<(), String> {
    let activation_policy = if visible_on_all_workspaces {
        tauri::ActivationPolicy::Accessory
    } else {
        tauri::ActivationPolicy::Regular
    };

    app.set_activation_policy(activation_policy)
        .map_err(|error| error.to_string())
}

#[cfg(not(target_os = "macos"))]
fn apply_native_app_policy<R: tauri::Runtime>(
    _app: &tauri::AppHandle<R>,
    _visible_on_all_workspaces: bool,
) -> Result<(), String> {
    Ok(())
}

#[cfg(target_os = "macos")]
fn apply_native_workspace_behavior<R: tauri::Runtime>(
    window: &tauri::WebviewWindow<R>,
    visible_on_all_workspaces: bool,
) -> Result<(), String> {
    let ns_window_ptr = window.ns_window().map_err(|error| error.to_string())?;

    if ns_window_ptr.is_null() {
        return Err("main window has no NSWindow handle".to_string());
    }

    let ns_window_address = ns_window_ptr as usize;
    window
        .run_on_main_thread(move || unsafe {
            apply_native_workspace_behavior_to_ns_window(
                ns_window_address as *mut NSWindow,
                visible_on_all_workspaces,
            );
        })
        .map_err(|error| error.to_string())
}

#[cfg(target_os = "macos")]
fn inspect_native_workspace_behavior<R: tauri::Runtime>(
    window: &tauri::WebviewWindow<R>,
) -> Result<String, String> {
    let ns_window_ptr = window.ns_window().map_err(|error| error.to_string())?;

    if ns_window_ptr.is_null() {
        return Err("main window has no NSWindow handle".to_string());
    }

    let visible_on_all_workspaces = MAIN_WINDOW_VISIBLE_ON_ALL_WORKSPACES.load(Ordering::Relaxed);
    let ns_window_address = ns_window_ptr as usize;
    let (sender, receiver) = mpsc::channel();

    window
        .run_on_main_thread(move || {
            let summary = unsafe {
                inspect_native_workspace_behavior_to_string(
                    ns_window_address as *mut NSWindow,
                    visible_on_all_workspaces,
                )
            };
            let _ = sender.send(summary);
        })
        .map_err(|error| error.to_string())?;

    receiver
        .recv_timeout(Duration::from_millis(700))
        .map_err(|error| error.to_string())
}

#[cfg(not(target_os = "macos"))]
fn inspect_native_workspace_behavior<R: tauri::Runtime>(
    _window: &tauri::WebviewWindow<R>,
) -> Result<String, String> {
    Ok("非 macOS 桌面模式".to_string())
}

#[cfg(target_os = "macos")]
unsafe fn apply_native_workspace_behavior_to_ns_window(
    ns_window_ptr: *mut NSWindow,
    visible_on_all_workspaces: bool,
) {
    let ns_window = &*ns_window_ptr;
    let all_spaces_behavior = NSWindowCollectionBehavior::CanJoinAllSpaces
        | NSWindowCollectionBehavior::CanJoinAllApplications
        | NSWindowCollectionBehavior::FullScreenAuxiliary
        | NSWindowCollectionBehavior::Stationary
        | NSWindowCollectionBehavior::IgnoresCycle;
    let mut collection_behavior = ns_window.collectionBehavior();

    if visible_on_all_workspaces {
        collection_behavior.insert(all_spaces_behavior);
        ns_window.setCanHide(false);
        ns_window.setHidesOnDeactivate(false);
    } else {
        collection_behavior.remove(all_spaces_behavior);
        ns_window.setCanHide(true);
    }

    ns_window.setCollectionBehavior(collection_behavior);
    ns_window.setLevel(NSStatusWindowLevel);

    if visible_on_all_workspaces {
        ns_window.orderFrontRegardless();
    }
}

#[cfg(target_os = "macos")]
unsafe fn inspect_native_workspace_behavior_to_string(
    ns_window_ptr: *mut NSWindow,
    visible_on_all_workspaces: bool,
) -> String {
    let ns_window = &*ns_window_ptr;
    let collection_behavior = ns_window.collectionBehavior();
    let level = ns_window.level();
    let can_hide = ns_window.canHide();
    let hides_on_deactivate = ns_window.hidesOnDeactivate();
    let mut parts = vec![if visible_on_all_workspaces {
        "小工具模式".to_string()
    } else {
        "普通模式".to_string()
    }];

    if collection_behavior.contains(NSWindowCollectionBehavior::CanJoinAllSpaces) {
        parts.push("Spaces".to_string());
    }

    if collection_behavior.contains(NSWindowCollectionBehavior::CanJoinAllApplications) {
        parts.push("全应用".to_string());
    }

    if collection_behavior.contains(NSWindowCollectionBehavior::FullScreenAuxiliary) {
        parts.push("全屏辅助".to_string());
    }

    if collection_behavior.contains(NSWindowCollectionBehavior::Stationary) {
        parts.push("固定".to_string());
    }

    if !can_hide {
        parts.push("不随应用隐藏".to_string());
    }

    if !hides_on_deactivate {
        parts.push("失焦不隐藏".to_string());
    }

    parts.push(format!("behavior 0x{:x}", collection_behavior.bits()));
    parts.push(format!("level {level}"));
    parts.join(" · ")
}

#[cfg(not(target_os = "macos"))]
fn apply_native_workspace_behavior<R: tauri::Runtime>(
    _window: &tauri::WebviewWindow<R>,
    _visible_on_all_workspaces: bool,
) -> Result<(), String> {
    Ok(())
}

#[tauri::command]
fn update_tray_tooltip(app: tauri::AppHandle, tooltip: String) -> Result<(), String> {
    if let Some(tray) = app.tray_by_id("time-journey-tray") {
        tray.set_tooltip(Some(tooltip.as_str()))
            .map_err(|error| error.to_string())?;
    }

    Ok(())
}

#[tauri::command]
fn start_window_drag(window: tauri::WebviewWindow) -> Result<(), String> {
    window.start_dragging().map_err(|error| error.to_string())
}

#[tauri::command]
fn read_text_file(path: String) -> Result<String, String> {
    fs::read_to_string(path).map_err(|error| error.to_string())
}

#[tauri::command]
fn write_text_file(path: String, contents: String) -> Result<(), String> {
    fs::write(path, contents).map_err(|error| error.to_string())
}
