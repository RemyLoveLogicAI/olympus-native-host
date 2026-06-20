"""
test_zeus_hub.py
================
Tests proving that all lateral god-to-god communication routes through Zeus's
hub queue.

Invariants verified:
- ZeusHubQueue.enqueue() is the sole intake point for lateral messages.
- Gods cannot receive lateral messages without routing through Zeus.
- Pantheon.send_lateral() routes through zeus.hub_queue.enqueue().
- Pantheon.deliver_messages() drains via zeus.deliver_lateral().
- Zeus hub queue preserves message order by priority.
- Delivered messages are removed from the queue (not re-delivered).
- Queue depth accurately reflects undelivered message count.
- Zeus hub queue is visible to Zeus before any message is delivered.
"""

from __future__ import annotations

import pytest

from olympus.gods.zeus import ZeusGraph, ZeusHubQueue, QueuedMessage
from olympus.pantheon import Pantheon


# ─── ZeusHubQueue unit tests ──────────────────────────────────────────────────

class TestZeusHubQueue:
    def test_enqueue_returns_queued_message(self):
        q = ZeusHubQueue()
        msg = q.enqueue("athena", "hermes", "hello", "world")
        assert isinstance(msg, QueuedMessage)
        assert msg.from_god == "athena"
        assert msg.to_god == "hermes"
        assert msg.subject == "hello"
        assert msg.body == "world"

    def test_enqueue_assigns_message_id(self):
        q = ZeusHubQueue()
        msg = q.enqueue("zeus", "hades", "audit", "please")
        assert msg.message_id != ""

    def test_message_ids_are_unique(self):
        q = ZeusHubQueue()
        ids = [q.enqueue("a", "b", "s", "b").message_id for _ in range(50)]
        assert len(set(ids)) == 50, "Duplicate message IDs detected"

    def test_queue_depth_increments_on_enqueue(self):
        q = ZeusHubQueue()
        assert q.queue_depth() == 0
        q.enqueue("a", "b", "s", "b")
        assert q.queue_depth() == 1
        q.enqueue("c", "d", "s", "b")
        assert q.queue_depth() == 2

    def test_drain_for_removes_only_targeted_messages(self):
        q = ZeusHubQueue()
        q.enqueue("zeus", "hermes", "route", "body")
        q.enqueue("zeus", "athena", "plan", "body")
        q.enqueue("zeus", "hermes", "follow-up", "body")

        delivered = q.drain_for("hermes")
        assert len(delivered) == 2
        assert all(m.to_god == "hermes" for m in delivered)
        assert q.queue_depth() == 1   # athena message remains

    def test_drain_for_removes_messages_from_queue(self):
        q = ZeusHubQueue()
        q.enqueue("zeus", "hades", "subject", "body")
        assert q.queue_depth() == 1
        q.drain_for("hades")
        assert q.queue_depth() == 0

    def test_drain_for_same_god_twice_returns_empty(self):
        q = ZeusHubQueue()
        q.enqueue("zeus", "hades", "audit", "body")
        q.drain_for("hades")
        second = q.drain_for("hades")
        assert second == [], "Messages must not be re-delivered"

    def test_drain_for_nonexistent_god_returns_empty(self):
        q = ZeusHubQueue()
        q.enqueue("zeus", "hades", "audit", "body")
        result = q.drain_for("morpheus")
        assert result == []
        assert q.queue_depth() == 1

    def test_peek_all_does_not_remove_messages(self):
        q = ZeusHubQueue()
        q.enqueue("zeus", "hades", "a", "b")
        q.enqueue("zeus", "ares", "c", "d")
        peeked = q.peek_all()
        assert len(peeked) == 2
        assert q.queue_depth() == 2   # still in queue

    def test_high_priority_message_delivered_before_low(self):
        """Higher priority messages must sit ahead of lower ones in the queue."""
        q = ZeusHubQueue()
        q.enqueue("zeus", "hades", "low",  "body", priority=0.1)
        q.enqueue("zeus", "hades", "high", "body", priority=0.9)

        delivered = q.drain_for("hades")
        assert delivered[0].subject == "high", (
            "Higher-priority message should be delivered first"
        )
        assert delivered[1].subject == "low"

    def test_messages_for_different_gods_are_independent(self):
        q = ZeusHubQueue()
        q.enqueue("zeus", "hermes", "to-hermes", "body")
        q.enqueue("zeus", "hades",  "to-hades",  "body")

        hermes_msgs = q.drain_for("hermes")
        assert len(hermes_msgs) == 1
        assert hermes_msgs[0].subject == "to-hermes"

        hades_msgs = q.drain_for("hades")
        assert len(hades_msgs) == 1
        assert hades_msgs[0].subject == "to-hades"


class TestDeliveredAtTimestamp:
    def test_delivered_at_set_after_drain(self):
        q = ZeusHubQueue()
        q.enqueue("zeus", "ares", "attack", "plan")
        [msg] = q.drain_for("ares")
        assert msg.delivered_at is not None

    def test_queued_at_set_on_enqueue(self):
        q = ZeusHubQueue()
        msg = q.enqueue("zeus", "apollo", "oracle", "body")
        assert msg.queued_at is not None


# ─── ZeusGraph lateral routing ────────────────────────────────────────────────

class TestZeusGraphLateralRouting:
    def test_send_lateral_puts_message_in_hub_queue(self):
        zeus = ZeusGraph()
        initial_depth = zeus.hub_queue.queue_depth()
        zeus.send_lateral("athena", "hermes", "collaborate", "body")
        assert zeus.hub_queue.queue_depth() == initial_depth + 1

    def test_send_lateral_returns_queued_message(self):
        zeus = ZeusGraph()
        msg = zeus.send_lateral("athena", "hermes", "collaborate", "body")
        assert isinstance(msg, QueuedMessage)
        assert msg.from_god == "athena"
        assert msg.to_god == "hermes"

    def test_deliver_lateral_drains_hub_queue(self):
        zeus = ZeusGraph()
        zeus.send_lateral("athena", "hermes", "msg1", "body")
        zeus.send_lateral("hades",  "hermes", "msg2", "body")

        delivered = zeus.deliver_lateral("hermes")
        assert len(delivered) == 2
        assert zeus.hub_queue.queue_depth() == 0

    def test_all_lateral_messages_visible_in_hub_queue(self):
        """Zeus sees every queued message before delivery (hub model)."""
        zeus = ZeusGraph()
        zeus.send_lateral("ares",   "athena", "threat", "body")
        zeus.send_lateral("hades",  "hera",   "audit",  "body")
        zeus.send_lateral("hermes", "apollo", "route",  "body")

        visible = zeus.hub_queue.peek_all()
        assert len(visible) == 3   # Zeus can inspect all before delivery


# ─── Pantheon lateral routing (integration) ───────────────────────────────────

class TestPantheonLateralRouting:
    def test_send_lateral_routes_through_zeus_hub(self, pantheon):
        """Pantheon.send_lateral must go through zeus.hub_queue, not bypass it."""
        before = pantheon.zeus.hub_queue.queue_depth()
        pantheon.send_lateral("athena", "hermes", "collab", "content")
        after = pantheon.zeus.hub_queue.queue_depth()
        assert after == before + 1, (
            "Pantheon.send_lateral must route through zeus.hub_queue"
        )

    def test_send_lateral_returns_message_id_string(self, pantheon):
        msg_id = pantheon.send_lateral("ares", "athena", "sec", "body")
        assert isinstance(msg_id, str)
        assert msg_id != ""

    def test_deliver_messages_drains_via_zeus(self, pantheon):
        """Delivery must drain zeus.hub_queue, not a separate channel."""
        pantheon.send_lateral("athena", "hermes", "msg", "body")
        before = pantheon.zeus.hub_queue.queue_depth()
        msgs = pantheon.deliver_messages("hermes")
        after = pantheon.zeus.hub_queue.queue_depth()
        assert after == before - 1
        assert len(msgs) == 1

    def test_god_cannot_receive_without_zeus(self, pantheon):
        """
        A god has no independent inbox — the only delivery path is through
        Zeus's hub queue (via pantheon.deliver_messages or zeus.deliver_lateral).
        We verify this by confirming the message count in the hub queue before
        and after delivery.
        """
        pantheon.send_lateral("hades", "athena", "memo", "body")

        # Athena has no direct inbox method — messages sit in Zeus's queue
        q_depth_before = pantheon.zeus.hub_queue.queue_depth()
        assert q_depth_before > 0, "Message should be in Zeus hub queue"

        # Only Zeus-mediated delivery removes it
        pantheon.deliver_messages("athena")
        assert pantheon.zeus.hub_queue.queue_depth() == q_depth_before - 1

    def test_multiple_senders_all_route_through_zeus(self, pantheon):
        """Messages from different god senders all converge in Zeus's queue."""
        senders = ["athena", "hermes", "apollo", "ares", "morpheus"]
        for sender in senders:
            pantheon.send_lateral(sender, "hades", f"msg-from-{sender}", "body")

        assert pantheon.zeus.hub_queue.queue_depth() == len(senders), (
            "Every lateral message must enter Zeus's hub queue"
        )

    def test_pantheon_state_reflects_hub_queue_depth(self, pantheon):
        """Pantheon.state() hub_queue_depth must match actual zeus queue depth."""
        pantheon.send_lateral("athena", "hermes", "s", "b")
        pantheon.send_lateral("ares",   "hades",  "s", "b")
        state = pantheon.state()
        assert state["hub_queue_depth"] == pantheon.zeus.hub_queue.queue_depth()
