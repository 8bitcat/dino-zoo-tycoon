import Foundation
import Capacitor
import GameKit

// 🏆 s2: Game Center för spelets topplistor (js/core/gamecenter.js).
//   loggaIn()                          → { inloggad }   (tyst om spelaren redan är inloggad; annars Apples ruta en gång)
//   skickaPoang({ lista, poang })      → {}             (lista = topplistans id i App Store Connect)
//   visa({ lista? })                   → {}             (Game Centers egen vy, en lista eller alla)
@objc(GameCenterPlugin)
public class GameCenterPlugin: CAPPlugin, CAPBridgedPlugin, GKGameCenterControllerDelegate {
    public let identifier = "GameCenterPlugin"
    public let jsName = "GameCenter"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "loggaIn", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "skickaPoang", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "visa", returnType: CAPPluginReturnPromise)
    ]
    private var vantar: [CAPPluginCall] = []
    private var fragat = false

    @objc func loggaIn(_ call: CAPPluginCall) {
        if GKLocalPlayer.local.isAuthenticated { call.resolve(["inloggad": true]); return }
        vantar.append(call)
        if fragat { return }
        fragat = true
        DispatchQueue.main.async {
            GKLocalPlayer.local.authenticateHandler = { [weak self] vc, _ in
                guard let self = self else { return }
                if let vc = vc {
                    self.bridge?.viewController?.present(vc, animated: true)
                    return
                }
                let ok = GKLocalPlayer.local.isAuthenticated
                let lista = self.vantar
                self.vantar = []
                for c in lista { c.resolve(["inloggad": ok]) }
            }
        }
    }

    @objc func skickaPoang(_ call: CAPPluginCall) {
        guard let lista = call.getString("lista"), let poang = call.getInt("poang") else { call.reject("lista och poang behövs"); return }
        guard GKLocalPlayer.local.isAuthenticated else { call.reject("inte inloggad"); return }
        GKLeaderboard.submitScore(poang, context: 0, player: GKLocalPlayer.local, leaderboardIDs: [lista]) { fel in
            if let fel = fel { call.reject(fel.localizedDescription) } else { call.resolve() }
        }
    }

    @objc func visa(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let vc: GKGameCenterViewController
            if let lista = call.getString("lista") {
                vc = GKGameCenterViewController(leaderboardID: lista, playerScope: .global, timeScope: .allTime)
            } else {
                vc = GKGameCenterViewController(state: .leaderboards)
            }
            vc.gameCenterDelegate = self
            self.bridge?.viewController?.present(vc, animated: true)
            call.resolve()
        }
    }

    public func gameCenterViewControllerDidFinish(_ gameCenterViewController: GKGameCenterViewController) {
        gameCenterViewController.dismiss(animated: true)
    }
}
