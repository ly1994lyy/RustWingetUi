#![cfg_attr(
    all(not(debug_assertions), target_os = "windows"),
    windows_subsystem = "windows"
)]

use std::os::windows::process::CommandExt;
use std::process::Command;

const CREATE_NO_WINDOW: u32 = 0x08000000;

// 1. 搜索软件
#[tauri::command]
fn search_software(query: &str) -> Result<String, String> {
    let output = Command::new("winget")
        .args(["search", query, "--accept-source-agreements"])
        .creation_flags(CREATE_NO_WINDOW)
        .output()
        .map_err(|e| e.to_string())?;
    Ok(String::from_utf8_lossy(&output.stdout).to_string())
}

// 2. 静默安装
#[tauri::command]
fn install_software(id: &str) -> Result<String, String> {
    let output = Command::new("winget")
        .args([
            "install",
            "--id",
            id,
            "-e",
            "--silent",
            "--accept-package-agreements",
            "--accept-source-agreements",
        ])
        .creation_flags(CREATE_NO_WINDOW)
        .output()
        .map_err(|e| e.to_string())?;

    if output.status.success() {
        Ok("安装成功".into())
    } else {
        Err(String::from_utf8_lossy(&output.stderr).to_string())
    }
}

// 3. 获取已安装列表
#[tauri::command]
fn get_installed_software() -> Result<String, String> {
    let output = Command::new("winget")
        .args(["list", "--accept-source-agreements"])
        .creation_flags(CREATE_NO_WINDOW)
        .output()
        .map_err(|e| e.to_string())?;
    Ok(String::from_utf8_lossy(&output.stdout).to_string())
}

// 4. 静默卸载
#[tauri::command]
fn uninstall_software(id: &str) -> Result<String, String> {
    let output = Command::new("winget")
        .args([
            "uninstall",
            "--id",
            id,
            "--silent",
            "--accept-source-agreements",
        ])
        .creation_flags(CREATE_NO_WINDOW)
        .output()
        .map_err(|e| e.to_string())?;

    if output.status.success() {
        Ok("卸载成功".into())
    } else {
        Err(String::from_utf8_lossy(&output.stderr).to_string())
    }
}

// 5. 获取可更新列表
#[tauri::command]
fn get_upgradable_software() -> Result<String, String> {
    let output = Command::new("winget")
        .args(["upgrade", "--accept-source-agreements"])
        .creation_flags(CREATE_NO_WINDOW)
        .output()
        .map_err(|e| e.to_string())?;
    Ok(String::from_utf8_lossy(&output.stdout).to_string())
}

// 6. 静默更新
#[tauri::command]
fn upgrade_software(id: &str) -> Result<String, String> {
    let output = Command::new("winget")
        .args([
            "upgrade",
            "--id",
            id,
            "--silent",
            "--accept-package-agreements",
            "--accept-source-agreements",
        ])
        .creation_flags(CREATE_NO_WINDOW)
        .output()
        .map_err(|e| e.to_string())?;

    if output.status.success() {
        Ok("更新成功".into())
    } else {
        Err(String::from_utf8_lossy(&output.stderr).to_string())
    }
}

fn main() {
    tauri::Builder::default()
        // 别忘了把所有新加的函数注册进来！
        .invoke_handler(tauri::generate_handler![
            search_software,
            install_software,
            get_installed_software,
            uninstall_software,
            get_upgradable_software,
            upgrade_software
        ])
        .run(tauri::generate_context!())
        .expect("Tauri 应用运行失败");
}
