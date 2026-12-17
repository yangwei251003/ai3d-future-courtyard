# Review-only camera. Godot's movie writer handles the still outside this script.
extends SceneTree

func _initialize() -> void:
    call_deferred("compose")

func compose() -> void:
    var courtyard = load("res://game/scripts/main.gd").new()
    root.add_child(courtyard)
    courtyard.get_node("NavigationDrone").visible = false
    courtyard.get_node("Player").process_mode = Node.PROCESS_MODE_DISABLED
    courtyard.get_node("Player").position = Vector3(0, 0, 4)
    for node in courtyard.get_children():
        if node is CanvasLayer or node is Control:
            node.visible = false
    var eye = Camera3D.new()
    eye.fov = 42.0
    eye.keep_aspect = Camera3D.KEEP_HEIGHT
    root.add_child(eye)
    eye.position = Vector3(15, 12, 17)
    eye.look_at(Vector3(0, 1.2, 0), Vector3.UP)
    eye.make_current()
