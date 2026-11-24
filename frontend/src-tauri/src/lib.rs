use std::sync::Mutex;
use tauri::{Manager, RunEvent};
use tauri_plugin_shell::process::{CommandChild, CommandEvent};
use tauri_plugin_shell::ShellExt;

/// Holds the .NET API sidecar process so it can be killed when the app exits.
struct Sidecar(Mutex<Option<CommandChild>>);

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .manage(Sidecar(Mutex::new(None)))
        .setup(|app| {
            // Start the bundled ASP.NET Core API (binaries/orche-api) on loopback.
            match app.shell().sidecar("orche-api") {
                Ok(cmd) => match cmd.spawn() {
                    Ok((mut rx, child)) => {
                        app.state::<Sidecar>().0.lock().unwrap().replace(child);
                        tauri::async_runtime::spawn(async move {
                            while let Some(event) = rx.recv().await {
                                match event {
                                    CommandEvent::Stdout(line) | CommandEvent::Stderr(line) => {
                                        println!("[orche-api] {}", String::from_utf8_lossy(&line));
                                    }
                                    _ => {}
                                }
                            }
                        });
                    }
                    Err(e) => eprintln!("[orche] failed to spawn orche-api sidecar: {e}"),
                },
                // In dev you can run the API yourself with `dotnet run`; the UI still loads.
                Err(e) => eprintln!("[orche] orche-api sidecar not found ({e}); run the backend manually in dev"),
            }
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building Orche")
        .run(|app, event| {
            if let RunEvent::Exit = event {
                if let Some(child) = app.state::<Sidecar>().0.lock().unwrap().take() {
                    let _ = child.kill();
                }
            }
        });
}
